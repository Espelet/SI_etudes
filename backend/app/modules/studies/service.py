"""Coordinate validation, permissions and domain operations for studies, assignments and
planning.
"""

from datetime import UTC, date, datetime
from decimal import Decimal
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository, ReferenceRepository
from app.modules.sites.models import Section
from app.modules.studies.distribution import StudyDistributionWrite
from app.modules.studies.lifecycle import LABELS, lifecycle_status, revision_label
from app.modules.studies.models import Study
from app.modules.studies.nature import StudyNature
from app.modules.studies.repository import StudyRepository
from app.modules.studies.schemas import (
    StudyAssignmentWrite,
    StudyLifecycleWrite,
    StudyPage,
    StudyPlanningWrite,
    StudyRead,
    StudyReferenceRead,
    StudyWrite,
)
from app.modules.users.repository import UserRepository


def study_read(repository: StudyRepository, study: Study) -> StudyRead:
    remaining = (
        study.planned_hours - study.consumed_hours if study.planned_hours is not None else None
    )
    assignment = repository.assignment(study.id)
    statuses = repository.statuses()
    stored = next(s.code for s in statuses if s.id == study.status_id)
    code = lifecycle_status(
        stored,
        study.validated_at is not None,
        study.planned_hours,
        study.consumed_hours,
        study.planned_end_date,
        date.today(),
        study.replan_required,
    )
    return StudyRead(
        organization_id=study.organization_id,
        communicated_end_date=study.communicated_end_date,
        planning_index=revision_label(study.planning_index or 0),
        workflow_stage=(
            study.workflow_history[-1]["stage"]
            if study.workflow_history
            and study.workflow_history[-1]["stage"] in ("section", "local")
            else None
        ),
        id=study.id,
        reference=study.reference,
        title=study.title,
        description=study.description,
        vehicle_park_id=study.vehicle_park_id,
        client=study.client,
        beneficiary=study.beneficiary,
        technical_contact=study.technical_contact,
        prescriber=study.prescriber,
        nature=study.nature,
        budget_code=study.budget_code,
        priority_id=study.priority_id,
        planned_hours=study.planned_hours,
        consumed_hours=study.consumed_hours,
        remaining_hours=remaining,
        start_date=study.start_date,
        requested_end_date=study.requested_end_date,
        planned_end_date=study.planned_end_date,
        status_id=next(s.id for s in statuses if s.code == code),
        status=LABELS[code],
        status_code=code,
        validated_at=study.validated_at,
        block_reason=study.block_reason,
        site_id=study.site_id,
        section_id=study.section_id,
        responsible_id=assignment.responsible_id if assignment else None,
        required_skill_ids=repository.skills(study.id),
        skill_distribution=repository.distribution(study.id),
        created_at=study.created_at,
        updated_at=study.updated_at,
    )


class StudyService:
    def __init__(self, session: Session, actor: Actor) -> None:
        self.session, self.actor = session, actor
        self.studies = StudyRepository(session)
        self.references = ReferenceRepository(session)
        self.audit = AuditRepository(session)

    def can_manage(self) -> bool:
        return "studies.manage" in self.actor.permissions

    def transition(self, study_id: UUID, payload: StudyLifecycleWrite) -> StudyRead:
        if payload.action != "validate" and (payload.site_id or payload.nature):
            raise DomainError(422, "Le site et la nature concernent uniquement la validation")
        if payload.action in ("block", "complete"):
            from app.modules.studies.workflow import WorkflowService, WorkflowWrite

            WorkflowService(self.session, self.actor).act(
                study_id, WorkflowWrite(action=payload.action, comment=payload.reason)
            )
            return self.get(study_id)
        lock_and_authorize(UserRepository(self.session), self.actor, "studies.manage")
        role = self.actor.role_code
        allowed = (
            ("PILOTE_CENTRAL", "ADMIN")
            if payload.action == "validate"
            else ("PILOTE_LOCAL", "ADMIN")
        )
        if role not in allowed:
            raise DomainError(403, "Cette transition est réservée au pilote habilité")
        before = self.get(study_id)
        if before.status_code == "TERMINEE":
            raise DomainError(422, "L’étude est déjà terminée")
        study = self.studies.get(study_id)
        assert study is not None
        if payload.action == "validate":
            if study.validated_at is not None:
                raise DomainError(422, "L’étude est déjà validée")
            site_id = payload.site_id or study.site_id
            site = self.references.get("sites", site_id) if site_id else None
            if site is None or not site.is_active:
                raise DomainError(422, "Choisissez un site actif")
            if study.section_id and site_id != study.site_id:
                raise DomainError(422, "Une section est déjà affectée : conservez son site")
            nature = payload.nature or study.nature
            if payload.site_id is not None and nature is None:
                raise DomainError(422, "Choisissez la nature de l’étude")
            study.site_id = site_id
            study.nature = nature
            if study.site_id is None or study.priority_id is None:
                raise DomainError(422, "Orientez et qualifiez la demande avant validation")
            study.validated_at = datetime.now(UTC)
        elif payload.action == "block":
            if not payload.reason:
                raise DomainError(422, "Le motif du blocage est obligatoire")
            study.block_reason = payload.reason
            study.status_id = next(s.id for s in self.studies.statuses() if s.code == "BLOQUEE")
        elif payload.action == "unblock":
            if before.status_code != "BLOQUEE":
                raise DomainError(422, "L’étude n’est pas bloquée")
            study.block_reason = ""
            study.status_id = next(s.id for s in self.studies.statuses() if s.code == "OUVERTE")
        else:
            study.status_id = next(s.id for s in self.studies.statuses() if s.code == "TERMINEE")
        study.updated_at = datetime.now(UTC)
        self.session.flush()
        after = study_read(self.studies, study)
        self.audit.add(
            self.actor.id,
            payload.action,
            "studies",
            study_id,
            before.model_dump(mode="json"),
            after.model_dump(mode="json"),
        )
        self.session.commit()
        return after

    def assign(self, study_id: UUID, payload: StudyAssignmentWrite) -> StudyRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "studies.manage")
        if self.actor.role_code not in ("PILOTE_LOCAL", "CHEF_SECTION", "ADMIN"):
            raise DomainError(403, "L’affectation relève du pilote local")
        before = self.get(study_id)
        study = self.studies.get(study_id)
        assert study is not None
        if study.workflow_history and study.workflow_history[-1]["stage"] in ("section", "local"):
            raise DomainError(409, "Traitez la demande en attente avant de changer l’affectation")
        if before.status_code in ("OUVERTE", "TERMINEE"):
            raise DomainError(
                422, "Validez l’étude avant affectation ; une étude terminée est figée"
            )
        self.check_section(payload.section_id)
        updated = before.model_copy(update=payload.model_dump())
        self.validate(updated)
        study = self.studies.get(study_id)
        assert study is not None
        study.section_id = payload.section_id
        if payload.responsible_id:
            self.studies.set_assignment(study_id, payload.responsible_id, self.actor.id)
        else:
            self.studies.clear_assignment(study_id)
        self.session.flush()
        after = study_read(self.studies, study)
        self.audit.add(
            self.actor.id,
            "assigned",
            "studies",
            study_id,
            before.model_dump(mode="json"),
            after.model_dump(mode="json"),
        )
        self.session.commit()
        return after

    def plan(self, study_id: UUID, payload: StudyPlanningWrite) -> StudyRead:
        from app.modules.studies.workflow import WorkflowService

        return WorkflowService(self.session, self.actor).propose_plan(study_id, payload)

    def management_site(self) -> UUID | None:
        from app.modules.planning.service import PlanningService

        return PlanningService(self.session, self.actor).scope()[0]

    def check_site(self, site_id: UUID | None) -> None:
        site = self.management_site()
        if site is not None and site != site_id:
            raise DomainError(403, "Étude hors de votre bureau d’études")

    def management_section(self) -> UUID | None:
        from app.modules.planning.service import PlanningService

        return PlanningService(self.session, self.actor).scope()[1]

    def check_section(self, section_id: UUID | None) -> None:
        from app.modules.planning.service import PlanningService

        _, section = PlanningService(self.session, self.actor).scope()
        if section is not None and section != section_id:
            raise DomainError(403, "Étude hors de votre section")

    def page(self, query: str, offset: int, limit: int) -> StudyPage:
        if not (self.can_manage() or "studies.read.assigned" in self.actor.permissions):
            raise DomainError(403, "Action non autorisée")
        items, total = self.studies.page(
            self.actor.id,
            self.can_manage(),
            query,
            offset,
            limit,
            self.management_site() if self.can_manage() else None,
            self.management_section() if self.can_manage() else None,
        )
        return StudyPage(items=[study_read(self.studies, study) for study in items], total=total)

    def distribute(self, study_id: UUID, payload: StudyDistributionWrite) -> StudyRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "studies.distribute")
        current = self.get(study_id)
        study = self.studies.get(study_id)
        assert study is not None
        skill_ids = [share.skill_id for share in payload.shares]
        for skill_id in skill_ids:
            skill = self.references.get("skills", skill_id)
            if skill is None or not skill.is_active:
                raise DomainError(422, "Spécialité absente ou désactivée")
        if current.responsible_id is None or not set(skill_ids).issubset(
            self.studies.user_skills(current.responsible_id)
        ):
            raise DomainError(422, "Le responsable doit détenir les deux spécialités")
        before = current.model_dump(mode="json")
        self.studies.set_distribution(study_id, payload.shares)
        self.session.flush()
        result = study_read(self.studies, study)
        after = result.model_dump(mode="json")
        if before != after:
            self.audit.add(
                self.actor.id, "study_distribution_updated", "studies", study_id, before, after
            )
        self.session.commit()
        return result

    def classify(self, study_id: UUID, nature: StudyNature | None) -> StudyRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "studies.manage")
        current = self.get(study_id)
        self.check_site(current.site_id)
        self.check_section(current.section_id)
        study = self.studies.get(study_id)
        assert study is not None
        if study.nature != nature:
            before: dict[str, object] = {"nature": study.nature}
            study.nature = nature
            self.audit.add(
                self.actor.id, "updated", "studies", study_id, before, {"nature": nature}
            )
            self.session.flush()
        result = study_read(self.studies, study)
        self.session.commit()
        return result

    def get(self, study_id: UUID) -> StudyRead:
        if not self.can_manage():
            self.actor.require("studies.read.assigned")
        study = self.studies.get(study_id)
        if study is None:
            raise DomainError(404, "Étude introuvable")
        if self.can_manage():
            self.check_site(study.site_id)
            self.check_section(study.section_id)
        if not self.can_manage() and not self.studies.is_responsible(self.actor.id, study_id):
            raise DomainError(403, "Action non autorisée")
        return study_read(self.studies, study)

    def reference_list(self, kind: str) -> list[StudyReferenceRead]:
        self.actor.require("studies.read.assigned")
        values = self.studies.statuses() if kind == "statuses" else self.studies.priorities()
        return [
            StudyReferenceRead(
                id=value.id,
                code=value.code,
                label=value.label,
                is_active=value.is_active,
                rank=getattr(value, "rank", None),
                sort_order=getattr(value, "sort_order", None),
            )
            for value in values
        ]

    def validate(self, payload: StudyWrite) -> None:
        for resource, item_id in (
            ("vehicle-parks", payload.vehicle_park_id),
            ("sites", payload.site_id),
            *[("skills", item) for item in payload.required_skill_ids],
        ):
            item = self.references.get(resource, item_id)
            if item is None or not item.is_active:
                raise DomainError(422, "Référence obligatoire absente ou désactivée")
        statuses = {item.id for item in self.studies.statuses() if item.is_active}
        priorities = {item.id for item in self.studies.priorities() if item.is_active}
        if payload.status_id not in statuses or payload.priority_id not in priorities:
            raise DomainError(422, "Statut ou priorité absent ou désactivé")
        if payload.section_id is None and payload.responsible_id is None:
            return
        if payload.section_id is None:
            raise DomainError(422, "Choisir ensemble la section et le responsable")
        section = self.references.get("sections", payload.section_id)
        if not isinstance(section, Section) or not section.is_active:
            raise DomainError(422, "Section introuvable")
        if section.site_id != payload.site_id:
            raise DomainError(422, "La section doit appartenir au site sélectionné")
        statuses = {item.id for item in self.studies.statuses() if item.is_active}
        priorities = {item.id for item in self.studies.priorities() if item.is_active}
        if payload.status_id not in statuses or payload.priority_id not in priorities:
            raise DomainError(422, "Statut ou priorité absent ou désactivé")
        if payload.responsible_id is None:
            return
        if not self.studies.responsible_is_valid(
            payload.responsible_id, payload.site_id, payload.section_id
        ):
            raise DomainError(
                422,
                "Le responsable doit être actif, responsable de projet et rattaché à la section",
            )
        if not set(payload.required_skill_ids).issubset(
            self.studies.user_skills(payload.responsible_id)
        ):
            raise DomainError(422, "Le responsable doit détenir les spécialités requises")

    def save(self, payload: StudyWrite, study_id: UUID | None = None) -> StudyRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "studies.manage")
        self.check_site(payload.site_id)
        self.check_section(payload.section_id)
        if study_id is None:
            payload = payload.model_copy(
                update={
                    "status_id": next(s.id for s in self.studies.statuses() if s.code == "OUVERTE")
                }
            )
        self.validate(payload)
        study = self.studies.get(study_id) if study_id else None
        if study_id and study is None:
            raise DomainError(404, "Étude introuvable")
        if study:
            self.check_site(study.site_id)
            self.check_section(study.section_id)
        if study is None:
            if payload.planned_hours is not None or payload.planned_end_date is not None:
                raise DomainError(422, "La charge et la fin planifiée seront renseignées par le RP")
            if self.actor.role_code == "PILOTE_CENTRAL" and (
                payload.section_id or payload.responsible_id
            ):
                raise DomainError(403, "L’affectation relève du pilote local")
        else:
            current = study_read(self.studies, study)
            if payload.site_id != current.site_id:
                raise DomainError(403, "Utiliser le changement de site du pilote central")
            if payload.status_id != current.status_id:
                raise DomainError(403, "Le statut est déterminé par le cycle de vie")
            if (
                payload.planned_hours != current.planned_hours
                or payload.planned_end_date != current.planned_end_date
            ):
                raise DomainError(403, "Utiliser la planification réservée au RP affecté")
            if payload.reference != current.reference:
                raise DomainError(422, "La référence ne peut pas être modifiée")
            if (payload.section_id, payload.responsible_id) != (
                current.section_id,
                current.responsible_id,
            ):
                raise DomainError(403, "Utiliser l’affectation locale dédiée")
        if (
            study
            and self.studies.distribution(study.id)
            and set(payload.required_skill_ids)
            != {share.skill_id for share in self.studies.distribution(study.id)}
        ):
            raise DomainError(422, "Modifier les spécialités depuis la ventilation de l’étude")
        before = study_read(self.studies, study).model_dump(mode="json") if study else None
        try:
            if study is None:
                month = datetime.now(ZoneInfo("Europe/Paris")).strftime("%Y-%m")
                number = self.studies.next_reference_number(month)
                if number > 9999:
                    raise DomainError(409, "Compteur mensuel des études épuisé")
                payload = payload.model_copy(update={"reference": f"{month}-{number:04d}"})
                study = Study(
                    created_by_id=self.actor.id,
                    consumed_hours=Decimal("0"),
                    **payload.model_dump(exclude={"responsible_id", "required_skill_ids"}),
                )
                self.session.add(study)
                self.session.flush()
            else:
                for key, value in payload.model_dump(
                    exclude={"responsible_id", "required_skill_ids"}
                ).items():
                    if key != "status_id" and (
                        key != "nature" or "nature" in payload.model_fields_set
                    ):
                        setattr(study, key, value)
            self.studies.set_skills(study.id, payload.required_skill_ids)
            if payload.responsible_id is not None:
                self.studies.set_assignment(study.id, payload.responsible_id, self.actor.id)
            self.session.flush()
            result = study_read(self.studies, study)
            after = result.model_dump(mode="json")
            if before != after:
                self.audit.add(
                    self.actor.id,
                    "created" if before is None else "updated",
                    "studies",
                    study.id,
                    before,
                    after,
                )
                if before and before["responsible_id"] != after["responsible_id"]:
                    self.audit.add(
                        self.actor.id,
                        "assigned",
                        "studies",
                        study.id,
                        {"responsible_id": before["responsible_id"]},
                        {"responsible_id": after["responsible_id"]},
                    )
            self.session.commit()
            return result
        except IntegrityError as exc:
            self.session.rollback()
            raise DomainError(
                409, "Référence d'étude déjà utilisée ou données incohérentes"
            ) from exc
