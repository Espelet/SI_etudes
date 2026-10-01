"""Typed request and response contracts for studies, assignments and planning, including boundary
validation.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.modules.studies.distribution import StudySkillShare
from app.modules.studies.nature import StudyNature


class StudyNatureWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nature: StudyNature | None


class StudyWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    reference: str = Field(default="", max_length=60)
    title: str = Field(min_length=1, max_length=240)
    description: str = Field(min_length=1, max_length=10000)
    vehicle_park_id: UUID
    client: str = Field(min_length=1, max_length=160)
    beneficiary: str = Field(min_length=1, max_length=160)
    technical_contact: str = Field(min_length=1, max_length=160)
    prescriber: str = Field(min_length=1, max_length=160)
    nature: StudyNature
    budget_code: str = Field(min_length=1, max_length=80)
    priority_id: UUID
    planned_hours: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    start_date: date
    requested_end_date: date
    planned_end_date: date | None = None
    status_id: UUID = UUID("00000000-0000-4000-8000-000000000020")
    site_id: UUID
    section_id: UUID | None = None
    responsible_id: UUID | None = None
    required_skill_ids: list[UUID] = Field(default_factory=list, max_length=100)

    @field_validator("required_skill_ids")
    @classmethod
    def required_skills_are_distinct(cls, value: list[UUID]) -> list[UUID]:
        if len(value) != len(set(value)):
            raise ValueError("Une spécialité requise ne peut être sélectionnée deux fois")
        return value

    @model_validator(mode="after")
    def dates_are_consistent(self) -> "StudyWrite":
        if self.requested_end_date < self.start_date:
            raise ValueError("La date de fin souhaitée doit être postérieure au début")
        if self.planned_end_date and self.planned_end_date < self.start_date:
            raise ValueError("La date de fin planifiée doit être postérieure au début")
        return self


class StudyRead(StudyWrite):
    nature: StudyNature | None = None  # type: ignore[assignment]
    budget_code: str = Field(default="", max_length=80)
    prescriber: str = Field(default="", max_length=160)
    site_id: UUID | None = None  # type: ignore[assignment]
    priority_id: UUID | None = None  # type: ignore[assignment]
    organization_id: UUID | None = None
    communicated_end_date: date | None = None
    planning_index: str = "A"
    workflow_stage: str | None = None
    status: str = "Ouvert"
    status_code: str = "OUVERTE"
    validated_at: datetime | None = None
    block_reason: str = ""
    skill_distribution: list[StudySkillShare] = Field(default_factory=list)
    id: UUID
    consumed_hours: Decimal
    remaining_hours: Decimal | None
    created_at: datetime
    updated_at: datetime


class StudyAssignmentWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    section_id: UUID
    responsible_id: UUID | None = None


class StudyPlanningWrite(BaseModel):
    client_comment: str = Field(default="", max_length=4000)
    comment: str = Field(default="", max_length=4000)
    model_config = ConfigDict(extra="forbid")
    planned_hours: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    planned_end_date: date


class StudyLifecycleWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    action: Literal["validate", "block", "unblock", "complete"]
    reason: str = Field(default="", max_length=4000)
    site_id: UUID | None = None
    nature: StudyNature | None = None


class StudyPage(BaseModel):
    items: list[StudyRead]
    total: int


class StudyReferenceRead(BaseModel):
    id: UUID
    code: str
    label: str
    is_active: bool
    rank: int | None = None
    sort_order: int | None = None
