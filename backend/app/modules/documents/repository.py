"""Database reads and persistence operations for document reservations, versions and validation,
using the caller-owned session.
"""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.documents.models import (
    DocumentDecision,
    DocumentNumber,
    DocumentType,
    DocumentVersion,
    StudyDocument,
)


class DocumentRepository:
    def __init__(self, session: Session):
        self.session = session

    def get(self, document_id: UUID) -> StudyDocument | None:
        return self.session.get(StudyDocument, document_id)

    def documents(self, study_id: UUID) -> list[StudyDocument]:
        return list(
            self.session.scalars(
                select(StudyDocument)
                .where(StudyDocument.study_id == study_id)
                .order_by(StudyDocument.number_id)
            )
        )

    def versions(self, document_id: UUID) -> list[DocumentVersion]:
        return list(
            self.session.scalars(
                select(DocumentVersion)
                .where(DocumentVersion.document_id == document_id)
                .order_by(DocumentVersion.version.desc())
            )
        )

    def decision_history(self, version_id: UUID) -> list[DocumentDecision]:
        return list(
            self.session.scalars(
                select(DocumentDecision)
                .where(DocumentDecision.version_id == version_id)
                .order_by(DocumentDecision.step)
            )
        )

    def number(self, number_id: int) -> DocumentNumber:
        number = self.session.get(DocumentNumber, number_id)
        assert number is not None
        return number

    def type(self, type_id: UUID) -> DocumentType | None:
        return self.session.get(DocumentType, type_id)

    def add(
        self, value: DocumentNumber | StudyDocument | DocumentVersion | DocumentDecision
    ) -> None:
        self.session.add(value)
        self.session.flush()
