"""SQLAlchemy persistence mappings for document reservations, versions and validation; schema
changes belong in Alembic migrations.
"""

from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.modules.sites.models import ReferenceColumns


class DocumentType(ReferenceColumns, Base):
    __tablename__ = "document_types"


class DocumentNumber(Base):
    __tablename__ = "document_numbers"
    id: Mapped[int] = mapped_column(Identity(), primary_key=True)
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    release_reason: Mapped[str | None] = mapped_column(String(1000))
    reserved_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    reserved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class StudyDocument(Base):
    __tablename__ = "study_documents"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    study_id: Mapped[UUID] = mapped_column(ForeignKey("studies.id"))
    type_id: Mapped[UUID] = mapped_column(ForeignKey("document_types.id"))
    number_id: Mapped[int] = mapped_column(ForeignKey("document_numbers.id"), unique=True)


class DocumentVersion(Base):
    __tablename__ = "document_versions"
    __table_args__ = (
        UniqueConstraint("document_id", "version", name="document_version_unique"),
        CheckConstraint("version > 0", name="document_version_positive"),
        CheckConstraint(
            "status IN ('BROUILLON','SOUMIS_VALIDATION','VALIDE','REFUSE','DIFFUSE')",
            name="document_status_valid",
        ),
    )
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    document_id: Mapped[UUID] = mapped_column(ForeignKey("study_documents.id"))
    version: Mapped[int]
    status: Mapped[str] = mapped_column(String(30), default="BROUILLON", server_default="BROUILLON")
    content: Mapped[dict[str, object]] = mapped_column(JSONB, default=dict, server_default="{}")
    study_snapshot: Mapped[dict[str, object]] = mapped_column(
        JSONB, default=dict, server_default="{}"
    )
    title: Mapped[str] = mapped_column(String(240))
    description: Mapped[str] = mapped_column(Text)
    change_reason: Mapped[str] = mapped_column(String(1000))
    created_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class DocumentDecision(Base):
    __tablename__ = "document_decisions"
    __table_args__ = (
        UniqueConstraint("version_id", "step", name="document_decision_step_unique"),
        CheckConstraint("step > 0", name="document_decision_step_positive"),
    )
    step: Mapped[int]
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    version_id: Mapped[UUID] = mapped_column(ForeignKey("document_versions.id"))
    actor_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    actor_name: Mapped[str] = mapped_column(String(160))
    action: Mapped[str] = mapped_column(String(30))
    previous_status: Mapped[str] = mapped_column(String(30))
    next_status: Mapped[str] = mapped_column(String(30))
    comment: Mapped[str] = mapped_column(String(1000))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
