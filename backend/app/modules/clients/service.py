"""Coordinate validation, permissions and domain operations for client organizations and external
studies.
"""

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository, ReferenceRepository
from app.modules.clients.models import ClientOrganization
from app.modules.clients.repository import ClientRepository
from app.modules.clients.schemas import (
    ClientFilters,
    ClientIntake,
    ClientMessage,
    ClientPage,
    ClientStudy,
    IntakeQualification,
    IntakeRead,
)
from app.modules.studies.lifecycle import LABELS, lifecycle_status
from app.modules.studies.models import Study
from app.modules.studies.repository import StudyRepository
from app.modules.users.repository import UserRepository


class ClientService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = ClientRepository(session)
        self.studies = StudyRepository(session)
        self.users = UserRepository(session)
        self.references = ReferenceRepository(session)
        self.audit = AuditRepository(session)

    def organization(self) -> ClientOrganization:
        self.actor.require("client.portal")
        if self.actor.role_code != "CLIENT":
            raise DomainError(403, "Choisissez le profil Client pour consulter le portail")
        profile = self.users.profile(self.actor.id)
        org = (
            self.repo.demo_organization()
            if self.actor.can_test_roles and self.actor.actual_role_code == "ADMIN"
            else self.repo.organization(profile.organization_id)
        )
        if org is None or not org.is_active:
            raise DomainError(403, "Aucun organisme Client actif habilité")
        return org

    def options(self) -> dict[str, object]:
        org = self.organization()
        return {
            "organization": org.label,
            "parks": [{"id": p.id, "label": p.label} for p in self.repo.parks()],
            "priorities": [
                {"id": p.id, "label": p.label, "code": p.code}
                for p in sorted(self.studies.priorities(), key=lambda p: p.code)
                if p.is_active
            ],
        }

    def central(self, write: bool = False) -> None:
        self.actor.require("studies.manage")
        if self.actor.role_code not in ("ADMIN", "PILOTE_CENTRAL"):
            raise DomainError(403, "Orientation réservée au pilote central")
        if write:
            lock_and_authorize(self.users, self.actor, "studies.manage")

    def read(self, study: Study) -> ClientStudy:
        stored = next(s.code for s in self.studies.statuses() if s.id == study.status_id)
        status = lifecycle_status(
            stored,
            study.validated_at is not None,
            study.planned_hours,
            study.consumed_hours,
            study.planned_end_date,
            date.today(),
            study.replan_required,
        )
        park = self.references.get("vehicle-parks", study.vehicle_park_id)
        return ClientStudy(
            id=study.id,
            reference=study.reference,
            title=study.title,
            description=study.description,
            vehicle_park_id=study.vehicle_park_id,
            vehicle_park=park.label if park else "Parc archivé",
            priority_id=study.priority_id,
            priority=next(
                (p.label for p in self.studies.priorities() if p.id == study.priority_id),
                "À qualifier",
            ),
            budget_code=study.budget_code,
            beneficiary=study.beneficiary,
            technical_contact=study.technical_contact,
            requested_end_date=study.requested_end_date,
            communicated_end_date=study.communicated_end_date,
            nature=study.nature,
            status=LABELS[status],
            status_code=status,
            created_at=study.created_at,
            messages=[
                ClientMessage(comment=m.comment, published_at=m.published_at)
                for m in self.repo.messages(study.id)
            ],
        )

    def get(self, study_id: UUID) -> ClientStudy:
        org = self.organization()
        study = self.studies.get(study_id)
        if study is None or study.organization_id != org.id:
            raise DomainError(404, "Étude introuvable")
        return self.read(study)

    def page(self, filters: ClientFilters) -> ClientPage:
        org = self.organization()
        rows = [self.read(s) for s in self.repo.studies(org.id)]
        rows = [
            s
            for s in rows
            if (not filters.statuses or s.status_code in filters.statuses)
            and (not filters.parks or s.vehicle_park_id in filters.parks)
            and (not filters.natures or s.nature in filters.natures)
        ]
        rows.sort(key=lambda s: s.id)
        if filters.sort == "deadline":
            # Dates non communiquées toujours en fin de liste.
            known = [s for s in rows if s.communicated_end_date is not None]
            known.sort(
                key=lambda s: s.communicated_end_date or date.max, reverse=filters.descending
            )
            rows = known + [s for s in rows if s.communicated_end_date is None]
        elif filters.sort == "reference":
            rows.sort(key=lambda s: s.reference, reverse=filters.descending)
        else:
            rows.sort(key=lambda s: s.created_at, reverse=filters.descending)
        return ClientPage(
            total=len(rows), items=rows[filters.offset : filters.offset + filters.limit]
        )

    def create(self, payload: ClientIntake) -> ClientStudy:
        lock_and_authorize(self.users, self.actor, "client.portal")
        org = self.organization()
        if payload.requested_end_date < date.today():
            raise DomainError(422, "La date souhaitée ne peut pas être passée")
        park = self.references.get("vehicle-parks", payload.vehicle_park_id)
        if park is None or not park.is_active:
            raise DomainError(422, "Choisissez un parc actif")
        if payload.priority_id not in {p.id for p in self.studies.priorities() if p.is_active}:
            raise DomainError(422, "Choisissez une priorité active")
        month = datetime.now(ZoneInfo("Europe/Paris")).strftime("%Y-%m")
        number = self.studies.next_reference_number(month)
        if number > 9999:
            raise DomainError(409, "Compteur mensuel des études épuisé")
        study = Study(
            **payload.model_dump(),
            reference=f"{month}-{number:04d}",
            organization_id=org.id,
            client=org.label,
            created_by_id=self.actor.id,
            prescriber="",
            site_id=None,
            start_date=date.today(),
            consumed_hours=Decimal(0),
            status_id=next(s.id for s in self.studies.statuses() if s.code == "OUVERTE"),
        )
        self.repo.add(study)
        result = self.read(study)
        self.audit.add(
            self.actor.id,
            "client_deposited",
            "studies",
            study.id,
            None,
            {**result.model_dump(mode="json"), "organization_id": str(org.id)},
        )
        self.session.commit()
        return result

    def intake(self) -> list[IntakeRead]:
        self.central()
        return [
            IntakeRead(**self.read(s).model_dump(), site_id=s.site_id, organization=org.label)
            for s in self.repo.intake()
            if (org := self.repo.organization(s.organization_id))
        ]

    def qualify(self, study_id: UUID, payload: IntakeQualification) -> None:
        self.central(write=True)
        study = self.studies.get(study_id)
        if study is None:
            raise DomainError(404, "Étude introuvable")
        if study.site_id is not None or study.organization_id is None or study.validated_at:
            raise DomainError(409, "Cette demande a déjà été orientée")
        site = self.references.get("sites", payload.site_id)
        if not site or not site.is_active:
            raise DomainError(422, "Choisissez un site actif")
        if payload.priority_id not in {p.id for p in self.studies.priorities() if p.is_active}:
            raise DomainError(422, "Choisissez une priorité active")
        if payload.start_date > study.requested_end_date:
            raise DomainError(422, "Le début demandé doit précéder la fin souhaitée")
        for key, value in payload.model_dump().items():
            setattr(study, key, value)
        self.audit.add(
            self.actor.id,
            "client_oriented",
            "studies",
            study.id,
            {"site_id": None},
            payload.model_dump(mode="json"),
        )
        self.session.commit()

    def link(self, study_id: UUID, organization_id: UUID) -> None:
        lock_and_authorize(self.users, self.actor, "users.manage")
        study = self.studies.get(study_id)
        org = self.repo.organization(organization_id)
        if study is None or org is None or not org.is_active:
            raise DomainError(422, "Étude et organisme actif requis")
        if study.organization_id is not None:
            raise DomainError(
                409, "Une étude déjà rattachée ne peut pas être transférée entre organismes"
            )
        study.organization_id = org.id
        self.audit.add(
            self.actor.id,
            "client_linked",
            "studies",
            study.id,
            None,
            {"organization_id": str(org.id)},
        )
        # Aucun historique interne ni ancienne échéance n'est publié lors de la reprise.
        self.session.commit()
