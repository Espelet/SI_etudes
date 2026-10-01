"""SQLAlchemy persistence mappings for studies, assignments and planning; schema changes belong in
Alembic migrations.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.modules.sites.models import ReferenceColumns
from app.modules.studies.nature import StudyNature


class StudyStatus(ReferenceColumns, Base):
    __tablename__ = "study_statuses"
    sort_order: Mapped[int] = mapped_column()


class StudyReferenceCounter(Base):
    __tablename__ = "study_reference_counters"
    month: Mapped[str] = mapped_column(String(7), primary_key=True)
    value: Mapped[int] = mapped_column()


class StudyPriority(ReferenceColumns, Base):
    __tablename__ = "study_priorities"
    rank: Mapped[int] = mapped_column()


class Study(Base):
    __tablename__ = "studies"
    organization_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("client_organizations.id", ondelete="RESTRICT"), index=True
    )
    communicated_end_date: Mapped[date | None] = mapped_column(Date)
    planning_index: Mapped[int] = mapped_column(default=0, server_default="0")
    replan_required: Mapped[bool] = mapped_column(default=False, server_default="false")
    workflow_history: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB, default=list, server_default="[]"
    )
    validated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    block_reason: Mapped[str] = mapped_column(Text, default="", server_default="")

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    reference: Mapped[str] = mapped_column(String(60), unique=True)
    title: Mapped[str] = mapped_column(String(240))
    description: Mapped[str] = mapped_column(Text)
    vehicle_park_id: Mapped[UUID] = mapped_column(
        ForeignKey("vehicle_parks.id", ondelete="RESTRICT")
    )
    client: Mapped[str] = mapped_column(String(160))
    beneficiary: Mapped[str] = mapped_column(String(160))
    technical_contact: Mapped[str] = mapped_column(String(160))
    prescriber: Mapped[str] = mapped_column(String(160))
    nature: Mapped[StudyNature | None] = mapped_column(
        Enum(
            StudyNature,
            native_enum=False,
            create_constraint=True,
            name="study_nature",
            values_callable=lambda enum: [item.value for item in enum],
        )
    )
    budget_code: Mapped[str] = mapped_column(String(80))
    priority_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("study_priorities.id", ondelete="RESTRICT")
    )
    planned_hours: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    consumed_hours: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))
    start_date: Mapped[date] = mapped_column(Date)
    requested_end_date: Mapped[date] = mapped_column(Date)
    planned_end_date: Mapped[date | None] = mapped_column(Date)
    status_id: Mapped[UUID] = mapped_column(ForeignKey("study_statuses.id", ondelete="RESTRICT"))
    site_id: Mapped[UUID | None] = mapped_column(ForeignKey("sites.id", ondelete="RESTRICT"))
    section_id: Mapped[UUID | None] = mapped_column(ForeignKey("sections.id", ondelete="RESTRICT"))
    created_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.clock_timestamp()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.clock_timestamp(),
        onupdate=func.clock_timestamp(),
    )


class StudyRequiredSkill(Base):
    __tablename__ = "study_required_skills"
    __table_args__ = (
        CheckConstraint(
            "percentage >= 0 AND percentage <= 100", name="study_skill_percentage_bounds"
        ),
    )
    percentage: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    study_id: Mapped[UUID] = mapped_column(
        ForeignKey("studies.id", ondelete="CASCADE"), primary_key=True
    )
    skill_id: Mapped[UUID] = mapped_column(
        ForeignKey("skills.id", ondelete="RESTRICT"), primary_key=True
    )


class StudyAssignment(Base):
    __tablename__ = "study_assignments"
    __table_args__ = (UniqueConstraint("study_id", name="uq_study_current_assignment"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    study_id: Mapped[UUID] = mapped_column(ForeignKey("studies.id", ondelete="CASCADE"))
    responsible_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))
    assigned_by_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.clock_timestamp()
    )
