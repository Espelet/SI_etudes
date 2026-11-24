"""Coordinate validation, permissions and domain operations for document reservations, versions and
validation.
"""

import json
from datetime import UTC, datetime
from hashlib import sha256
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository, ReferenceRepository
from app.modules.documents.models import (
    DocumentDecision,
    DocumentNumber,
    DocumentVersion,
    StudyDocument,
)
from app.modules.documents.repository import DocumentRepository
from app.modules.documents.schemas import (
    DecisionRead,
    DocumentRead,
    DraftWrite,
    NextVersionWrite,
    ReleaseWrite,
    ReserveWrite,
    VersionRead,
    WorkflowWrite,
)
from app.modules.studies.service import StudyService
from app.modules.users.repository import UserRepository


class DocumentService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = DocumentRepository(session)

    def lock(self, permission: str) -> None:
        self.actor.require(permission)
        # A development role simulation retains the actual administrator identity.
        actual_permission = (
            "users.manage"
            if self.actor.can_test_roles and self.actor.actual_role_code == "ADMIN"
            else permission
        )
        lock_and_authorize(
            UserRepository(self.session), self.actor_for_lock(actual_permission), actual_permission
        )

    def actor_for_lock(self, permission: str) -> Actor:
        if permission == "users.manage":
            return Actor(self.actor.id, frozenset({permission}), "ADMIN", "ADMIN")
        return self.actor

    def snapshot(self, study_id: UUID, type_id: UUID) -> dict[str, object]:
        study = StudyService(self.session, self.actor).get(study_id)
        result = study.model_dump(mode="json")
        kind = self.repo.type(type_id)
        assert kind is not None
        result["document_type_code"], result["document_type_label"] = kind.code, kind.label
        references = ReferenceRepository(self.session)
        for key, resource, identifier in (
            ("site", "sites", study.site_id),
            ("section", "sections", study.section_id),
            ("park", "vehicle-parks", study.vehicle_park_id),
        ):
            reference = references.get(resource, identifier) if identifier else None
            result[key] = reference.label if reference else str(identifier)
        users = UserRepository(self.session)
        responsible = users.get(study.responsible_id) if study.responsible_id else None
        author = users.get(self.actor.id)
        result["responsible"] = (
            responsible.display_name if responsible else str(study.responsible_id)
        )
        result["author_name"] = author.display_name if author else str(self.actor.id)
        return result

    def actions(self, version: VersionRead, released: bool) -> list[str]:
        if released:
            return []
        if version.status == "BROUILLON" and "documents.manage" in self.actor.permissions:
            return ["submit"]
        if version.status == "SOUMIS_VALIDATION" and "documents.validate" in self.actor.permissions:
            section_approved = any(d.action == "approve_section" for d in version.decisions)
            expected_role = "PILOTE_LOCAL" if section_approved else "CHEF_SECTION"
            if self.actor.role_code == expected_role:
                return ["approve", "reject"]
        if version.status == "VALIDE" and "documents.manage" in self.actor.permissions:
            return ["distribute"]
        return []

    def authorize(self, study_id: UUID) -> None:
        self.actor.require("documents.read")
        StudyService(self.session, self.actor).get(study_id)

    def read(self, document: StudyDocument) -> DocumentRead:
        number = self.repo.number(document.number_id)
        kind = self.repo.type(document.type_id)
        assert kind is not None
        versions = []
        for row in self.repo.versions(document.id):
            version = VersionRead.model_validate(row)
            version.decisions = [
                DecisionRead.model_validate(d) for d in self.repo.decision_history(row.id)
            ]
            version.revision = sha256(
                json.dumps(
                    {"id": str(row.id), "content": row.content, "snapshot": row.study_snapshot},
                    sort_keys=True,
                ).encode()
            ).hexdigest()
            versions.append(version)
        if versions:
            versions[0].allowed_actions = self.actions(versions[0], number.released_at is not None)
        return DocumentRead(
            released_at=number.released_at,
            release_reason=number.release_reason,
            can_release=number.released_at is None
            and versions[0].status in ("BROUILLON", "REFUSE")
            and number.reserved_by_id == self.actor.id
            and "documents.manage" in self.actor.permissions,
            can_edit_draft=number.released_at is None
            and versions[0].status == "BROUILLON"
            and "documents.manage" in self.actor.permissions,
            can_version=number.released_at is None
            and versions[0].status != "SOUMIS_VALIDATION"
            and "documents.manage" in self.actor.permissions,
            id=document.id,
            study_id=document.study_id,
            type_id=document.type_id,
            type_label=kind.label,
            type_code=kind.code,
            number=f"DOC-{number.id:08d}",
            reserved_by_id=number.reserved_by_id,
            reserved_at=number.reserved_at,
            versions=versions,
        )

    def page(self, study_id: UUID) -> list[DocumentRead]:
        self.authorize(study_id)
        return [self.read(d) for d in self.repo.documents(study_id)]

    def reserve(self, study_id: UUID, payload: ReserveWrite) -> DocumentRead:
        self.lock("documents.manage")
        self.authorize(study_id)
        kind = self.repo.type(payload.type_id)
        if kind is None or not kind.is_active:
            raise DomainError(422, "Type documentaire absent ou désactivé")
        number = DocumentNumber(reserved_by_id=self.actor.id)
        self.repo.add(number)
        document = StudyDocument(study_id=study_id, type_id=kind.id, number_id=number.id)
        self.repo.add(document)
        self.repo.add(
            DocumentVersion(
                document_id=document.id,
                version=1,
                study_snapshot=self.snapshot(study_id, kind.id),
                created_by_id=self.actor.id,
                change_reason="Réservation du document",
                **payload.model_dump(exclude={"type_id", "change_reason"}),
            )
        )
        result = self.read(document)
        AuditRepository(self.session).add(
            self.actor.id,
            "document_reserved",
            "study-documents",
            document.id,
            None,
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result

    def version(self, document_id: UUID, payload: NextVersionWrite) -> DocumentRead:
        self.lock("documents.manage")
        document = self.repo.get(document_id)
        if document is None:
            raise DomainError(404, "Document introuvable")
        self.authorize(document.study_id)
        before = self.read(document)
        if before.released_at is not None:
            raise DomainError(409, "Ce numéro documentaire a été libéré")
        if not before.can_version:
            raise DomainError(409, "Une validation est en cours")
        current = before.versions[0].version
        if payload.expected_version != current:
            raise DomainError(409, "Une nouvelle version existe. Rechargez le document.")
        self.repo.add(
            DocumentVersion(
                document_id=document.id,
                version=current + 1,
                study_snapshot=self.snapshot(document.study_id, document.type_id),
                created_by_id=self.actor.id,
                title=before.versions[-1].title,
                description=before.versions[-1].description,
                change_reason=f"Création automatique de la version {current + 1}",
                content=payload.content.model_dump(),
            )
        )
        result = self.read(document)
        AuditRepository(self.session).add(
            self.actor.id,
            "document_versioned",
            "study-documents",
            document.id,
            before.model_dump(mode="json"),
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result

    def save_draft(self, document_id: UUID, version_id: UUID, payload: DraftWrite) -> DocumentRead:
        self.lock("documents.manage")
        document = self.repo.get(document_id)
        if document is None:
            raise DomainError(404, "Document introuvable")
        self.authorize(document.study_id)
        before = self.read(document)
        current = before.versions[0]
        if not before.can_edit_draft or current.id != version_id:
            raise DomainError(409, "Seul le dernier brouillon non libéré peut être modifié")
        if current.revision != payload.expected_revision:
            raise DomainError(409, "Le brouillon a été modifié. Rechargez-le avant d’enregistrer.")
        row = self.repo.versions(document.id)[0]
        row.content = payload.content.model_dump()
        result = self.read(document)
        AuditRepository(self.session).add(
            self.actor.id,
            "document_draft_saved",
            "study-documents",
            document.id,
            before.model_dump(mode="json"),
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result

    def release(self, document_id: UUID, payload: ReleaseWrite) -> DocumentRead:
        self.lock("documents.manage")
        document = self.repo.get(document_id)
        if document is None:
            raise DomainError(404, "Document introuvable")
        self.authorize(document.study_id)
        number = self.repo.number(document.number_id)
        if number.reserved_by_id != self.actor.id:
            raise DomainError(403, "Seul l’auteur de la réservation peut libérer ce numéro")
        if number.released_at is not None:
            raise DomainError(409, "Ce numéro documentaire est déjà libéré")
        before = self.read(document)
        if not before.can_release:
            raise DomainError(409, "Seul un numéro en brouillon ou refusé peut être libéré")
        number.released_at = datetime.now(UTC)
        number.release_reason = payload.reason
        result = self.read(document)
        AuditRepository(self.session).add(
            self.actor.id,
            "document_released",
            "study-documents",
            document.id,
            before.model_dump(mode="json"),
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result

    def workflow(self, document_id: UUID, version_id: UUID, payload: WorkflowWrite) -> DocumentRead:
        permission = (
            "documents.validate" if payload.action in ("approve", "reject") else "documents.manage"
        )
        self.lock(permission)
        document = self.repo.get(document_id)
        if document is None:
            raise DomainError(404, "Document introuvable")
        self.authorize(document.study_id)
        before = self.read(document)
        current = before.versions[0]
        if (
            current.id != version_id
            or current.status != payload.expected_status
            or len(current.decisions) != payload.expected_decisions
        ):
            raise DomainError(409, "Le document a évolué. Rechargez sa dernière version.")
        if payload.action not in current.allowed_actions:
            raise DomainError(403, "Cette action n’est pas autorisée à cette étape")
        if payload.action == "reject" and not payload.comment:
            raise DomainError(422, "Le motif du refus est obligatoire")
        if payload.action == "submit" and payload.expected_revision != current.revision:
            raise DomainError(
                409, "Le brouillon a été modifié. Rechargez-le avant de le soumettre."
            )
        if payload.action == "submit" and any(
            not op.title
            or not op.instructions
            or any(
                not control.characteristic or not control.expected_value for control in op.controls
            )
            for op in current.content.operations
        ):
            raise DomainError(422, "Complétez les opérations et les contrôles avant la soumission")
        if payload.action == "submit" and not current.study_snapshot:
            raise DomainError(
                422, "Créez une nouvelle version pour archiver les données de l’étude"
            )
        next_status = current.status
        action: str = payload.action
        if action == "submit":
            next_status = "SOUMIS_VALIDATION"
        elif action == "approve":
            if self.actor.role_code == "CHEF_SECTION":
                action = "approve_section"
            else:
                action, next_status = "approve_local", "VALIDE"
        elif action == "reject":
            next_status = "REFUSE"
        elif action == "distribute":
            next_status = "DIFFUSE"
        row = self.repo.versions(document.id)[0]
        row.status = next_status
        user = UserRepository(self.session).get(self.actor.id)
        assert user is not None
        self.repo.add(
            DocumentDecision(
                version_id=row.id,
                step=len(current.decisions) + 1,
                actor_id=self.actor.id,
                actor_name=user.display_name,
                action=action,
                previous_status=current.status,
                next_status=next_status,
                comment=payload.comment,
            )
        )
        result = self.read(document)
        AuditRepository(self.session).add(
            self.actor.id,
            "document_" + action,
            "study-documents",
            document.id,
            before.model_dump(mode="json"),
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result

    def export(self, document_id: UUID, version_id: UUID, format: str) -> tuple[bytes, str]:
        from app.modules.documents.docx import generate_docx
        from app.modules.documents.pdf import generate_pdf

        self.actor.require("documents.read")
        document = self.repo.get(document_id)
        if document is None:
            raise DomainError(404, "Document introuvable")
        self.authorize(document.study_id)
        result = self.read(document)
        version = next((v for v in result.versions if v.id == version_id), None)
        if version is None:
            raise DomainError(404, "Version introuvable")
        result.type_code = str(version.study_snapshot.get("document_type_code", result.type_code))
        result.type_label = str(
            version.study_snapshot.get("document_type_label", result.type_label)
        )
        renderer = generate_pdf if format == "pdf" else generate_docx
        return renderer(result, version), f"{result.number}-v{version.version}.{format}"
