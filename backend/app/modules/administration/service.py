"""Coordinate validation, permissions and domain operations for administration and
reference data.
"""

from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import (
    REFERENCE_MODELS,
    AuditRepository,
    Reference,
    ReferenceRepository,
)
from app.modules.administration.schemas import (
    AuditPage,
    AuditRead,
    ReferencePage,
    ReferenceRead,
    ReferenceWrite,
)
from app.modules.users.repository import UserRepository


def reference_read(item: Reference) -> ReferenceRead:
    return ReferenceRead(
        id=item.id,
        code=item.code,
        label=item.label,
        is_active=item.is_active,
        **{key: getattr(item, key, None) for key in ("site_id", "priority")},
    )


class ReferenceService:
    def __init__(self, session: Session, actor: Actor) -> None:
        self.session, self.actor = session, actor
        self.references = ReferenceRepository(session)
        self.audit = AuditRepository(session)

    def page(self, resource: str, offset: int, limit: int) -> ReferencePage:
        self.actor.require(
            "users.manage" if resource == "client-organizations" else "references.read"
        )
        if self.actor.role_code == "CHEF_SECTION" and resource in ("sites", "sections"):
            from app.modules.planning.service import PlanningService

            site, section = PlanningService(self.session, self.actor).scope()
            allowed = site if resource == "sites" else section
            values = [r for r in self.references.all(resource) if r.id == allowed]
            return ReferencePage(
                items=[reference_read(r) for r in values[offset : offset + limit]],
                total=len(values),
            )
        items, total = self.references.page(resource, offset, limit)
        return ReferencePage(items=[reference_read(item) for item in items], total=total)

    def save(
        self, resource: str, payload: ReferenceWrite, item_id: UUID | None = None
    ) -> ReferenceRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "references.manage")
        item = self.references.get(resource, item_id) if item_id else None
        if item_id and item is None:
            raise DomainError(404, "Référence introuvable")
        before = reference_read(item).model_dump(mode="json") if item else None
        allowed = {
            "sections": "site_id",
            "vehicle-parks": "priority",
        }.get(resource)
        for key in ("site_id", "priority"):
            value = getattr(payload, key)
            if key != allowed and value is not None:
                raise DomainError(422, "Champ incompatible avec ce référentiel")
            if key == allowed and value is None:
                raise DomainError(422, "Rattachement ou rang obligatoire")
        parent_resource = {"site_id": "sites"}.get(allowed or "")
        if parent_resource:
            parent = self.references.get(parent_resource, getattr(payload, allowed or ""))
            if parent is None or not parent.is_active:
                raise DomainError(422, "La référence parente doit être active")
        if item and self.references.in_use(resource, item.id):
            moving_parent = allowed == "site_id" and getattr(item, allowed or "") != getattr(
                payload, allowed or ""
            )
            if not payload.is_active or moving_parent:
                raise DomainError(
                    409,
                    "Référence utilisée : réaffectez ses éléments avant "
                    "de la désactiver ou déplacer",
                )
        data = payload.model_dump(
            exclude={key for key in ("site_id", "priority") if key != allowed}
        )
        try:
            if item is None:
                item = REFERENCE_MODELS[resource](**data)
                self.references.add(item)
            else:
                for key, value in data.items():
                    setattr(item, key, value)
            result = reference_read(item)
            after = result.model_dump(mode="json")
            if before != after:
                self.audit.add(
                    self.actor.id,
                    "created" if before is None else "updated",
                    resource,
                    item.id,
                    before,
                    after,
                )
            self.session.commit()
            return result
        except IntegrityError as exc:
            self.session.rollback()
            raise DomainError(409, "Code déjà utilisé ou référence incohérente") from exc


class AuditService:
    def __init__(self, session: Session, actor: Actor) -> None:
        self.audit, self.actor = AuditRepository(session), actor
        self.users = UserRepository(session)

    def page(
        self, resource: str | None, resource_id: UUID | None, offset: int, limit: int
    ) -> AuditPage:
        self.actor.require("audit.read")
        exclude_documents = "documents.read" not in self.actor.permissions
        if exclude_documents and resource == "study-documents":
            raise DomainError(403, "Accès aux informations documentaires non autorisé")
        items, total = self.audit.page(resource, resource_id, offset, limit, exclude_documents)
        result = []
        for item in items:
            author = self.users.get(item.actor_id) if item.actor_id else None
            entry = AuditRead.model_validate(item)
            entry.actor_name = author.display_name if author else None
            result.append(entry)
        return AuditPage(items=result, total=total)
