"""Database reads and persistence operations for administration and reference data, using the
caller-owned session.
"""

from typing import cast
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement

from app.modules.administration.models import AuditLog
from app.modules.clients.models import ClientOrganization
from app.modules.documents.models import DocumentType, StudyDocument
from app.modules.sites.models import Section, Site
from app.modules.time_tracking.models import ActivityCategory
from app.modules.users.models import Skill, UserProfile, UserSkill
from app.modules.vehicle_parks.models import VehiclePark

Reference = (
    ClientOrganization | DocumentType | Site | Section | Skill | VehiclePark | ActivityCategory
)
REFERENCE_MODELS: dict[str, type[Reference]] = {
    "client-organizations": ClientOrganization,
    "document-types": DocumentType,
    "sites": Site,
    "activity-categories": ActivityCategory,
    "sections": Section,
    "skills": Skill,
    "vehicle-parks": VehiclePark,
}


class ReferenceRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get(self, resource: str, item_id: UUID) -> Reference | None:
        return cast(Reference | None, self.session.get(REFERENCE_MODELS[resource], item_id))

    def all(self, resource: str) -> list[Reference]:
        model = REFERENCE_MODELS[resource]
        return list(self.session.scalars(select(model).order_by(model.code)))

    def page(self, resource: str, offset: int, limit: int) -> tuple[list[Reference], int]:
        model = REFERENCE_MODELS[resource]
        total = self.session.scalar(select(func.count()).select_from(model)) or 0
        return list(
            self.session.scalars(select(model).order_by(model.code).offset(offset).limit(limit))
        ), total

    def add(self, item: Reference) -> None:
        self.session.add(item)
        self.session.flush()

    def in_use(self, resource: str, item_id: UUID) -> bool:
        checks = {
            "client-organizations": [],
            "document-types": [select(StudyDocument.id).where(StudyDocument.type_id == item_id)],
            "activity-categories": [],
            "sites": [
                select(Section.id).where(Section.site_id == item_id),
                select(UserProfile.user_id).where(UserProfile.site_id == item_id),
            ],
            "sections": [select(UserProfile.user_id).where(UserProfile.section_id == item_id)],
            "skills": [select(UserSkill.user_id).where(UserSkill.skill_id == item_id)],
            "vehicle-parks": [],
        }
        return any(
            self.session.execute(statement.limit(1)).first() is not None
            for statement in checks[resource]
        )


class AuditRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def add(
        self,
        actor_id: UUID | None,
        action: str,
        resource: str,
        resource_id: UUID,
        before: dict[str, object] | None,
        after: dict[str, object],
    ) -> None:
        self.session.add(
            AuditLog(
                actor_id=actor_id,
                action=action,
                resource=resource,
                resource_id=resource_id,
                before=before,
                after=after,
            )
        )

    def page(
        self,
        resource: str | None,
        resource_id: UUID | None,
        offset: int,
        limit: int,
        exclude_documents: bool = False,
    ) -> tuple[list[AuditLog], int]:
        condition: list[ColumnElement[bool]] = []
        if exclude_documents:
            condition.append(AuditLog.resource != "study-documents")
        if resource is not None:
            condition.append(AuditLog.resource == resource)
        if resource_id is not None:
            condition.append(AuditLog.resource_id == resource_id)
        total = (
            self.session.scalar(select(func.count()).select_from(AuditLog).where(*condition)) or 0
        )
        items = list(
            self.session.scalars(
                select(AuditLog)
                .where(*condition)
                .order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
                .offset(offset)
                .limit(limit)
            )
        )
        return items, total
