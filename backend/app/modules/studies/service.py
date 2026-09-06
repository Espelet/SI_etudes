from decimal import Decimal
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository, ReferenceRepository
from app.modules.sites.models import Section
from app.modules.studies.distribution import StudyDistributionWrite
from app.modules.studies.models import Study
from app.modules.studies.nature import StudyNature
from app.modules.studies.repository import StudyRepository
from app.modules.studies.schemas import StudyPage, StudyRead, StudyReferenceRead, StudyWrite
from app.modules.users.repository import UserRepository


def study_read(repository: StudyRepository, study: Study) -> StudyRead:
    remaining = (
        study.planned_hours - study.consumed_hours if study.planned_hours is not None else None
    )
    assignment = repository.assignment(study.id)
    if assignment is None:
        raise RuntimeError("Une étude doit avoir un responsable")
    return StudyRead(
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
        is_rac=study.is_rac,
        is_innovation=study.is_innovation,
        budget_code=study.budget_code,
        priority_id=study.priority_id,
        planned_hours=study.planned_hours,
        consumed_hours=study.consumed_hours,
        remaining_hours=remaining,
        start_date=study.start_date,
        requested_end_date=study.requested_end_date,
        planned_end_date=study.planned_end_date,
        status_id=study.status_id,
        site_id=study.site_id,
        section_id=study.section_id,
        responsible_id=assignment.responsible_id,
        required_skill_ids=repository.skills(study.id),
        skill_distribution=study.skill_distribution or [],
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

    def management_site(self) -> UUID | None:
        from app.modules.planning.service import PlanningService

        return PlanningService(self.session, self.actor).scope()[0]

    def check_site(self, site_id: UUID) -> None:
        site = self.management_site()
        if site is not None and site != site_id:
            raise DomainError(403, "Étude hors de votre bureau d’études")

    def management_section(self) -> UUID | None:
        from app.modules.planning.service import PlanningService

        return PlanningService(self.session, self.actor).scope()[1]

    def check_section(self, section_id: UUID) -> None:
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
        if not set(skill_ids).issubset(self.studies.user_skills(current.responsible_id)):
            raise DomainError(422, "Le responsable doit détenir les deux spécialités")
        before = current.model_dump(mode="json")
        study.skill_distribution = [share.model_dump(mode="json") for share in payload.shares]
        self.studies.set_skills(study_id, skill_ids)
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
            ("sections", payload.section_id),
            *[("skills", item) for item in payload.required_skill_ids],
        ):
            item = self.references.get(resource, item_id)
            if item is None or not item.is_active:
                raise DomainError(422, "Référence obligatoire absente ou désactivée")
        section = self.references.get("sections", payload.section_id)
        if not isinstance(section, Section):
            raise DomainError(422, "Section introuvable")
        if section.site_id != payload.site_id:
            raise DomainError(422, "La section doit appartenir au site sélectionné")
        statuses = {item.id for item in self.studies.statuses() if item.is_active}
        priorities = {item.id for item in self.studies.priorities() if item.is_active}
        if payload.status_id not in statuses or payload.priority_id not in priorities:
            raise DomainError(422, "Statut ou priorité absent ou désactivé")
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
        self.validate(payload)
        study = self.studies.get(study_id) if study_id else None
        if study_id and study is None:
            raise DomainError(404, "Étude introuvable")
        if study:
            self.check_site(study.site_id)
            self.check_section(study.section_id)
        if (
            study
            and study.skill_distribution
            and set(payload.required_skill_ids)
            != {UUID(share["skill_id"]) for share in study.skill_distribution}
        ):
            raise DomainError(422, "Modifier les spécialités depuis la ventilation de l’étude")
        before = study_read(self.studies, study).model_dump(mode="json") if study else None
        try:
            if study is None:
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
                    if key != "nature" or "nature" in payload.model_fields_set:
                        setattr(study, key, value)
            self.studies.set_skills(study.id, payload.required_skill_ids)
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
