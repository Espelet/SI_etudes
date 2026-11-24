"""Typed request and response contracts for activity categories and time entries, including
boundary validation.
"""

from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.modules.studies.distribution import StudySkillShare


class TimeEntryWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    entry_date: date
    hours: Decimal = Field(gt=0, le=24, max_digits=8, decimal_places=2)
    study_id: UUID | None = None
    category_id: UUID | None = None

    @model_validator(mode="after")
    def one_target(self) -> "TimeEntryWrite":
        if (self.study_id is None) == (self.category_id is None):
            raise ValueError("Un pointage cible une étude ou une activité hors étude")
        return self


class TimeEntryRead(TimeEntryWrite):
    model_config = ConfigDict(from_attributes=True)
    id: UUID


class TimeEntryPage(BaseModel):
    items: list[TimeEntryRead]
    total: int


class DashboardStudy(BaseModel):
    nature: str | None = None
    park_priority: str | None = None
    site: str = ""
    skill_distribution: list[StudySkillShare] = []
    vehicle_park: str
    priority: str
    progress_percent: Decimal | None
    id: UUID
    reference: str
    title: str
    planned_hours: Decimal | None
    consumed_hours: Decimal
    remaining_hours: Decimal | None
    requested_end_date: date
    planned_end_date: date | None
    status: str
    requires_replanning: bool
