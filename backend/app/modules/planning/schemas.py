"""Typed request and response contracts for capacity, workload and reporting, including boundary
validation.
"""

from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PeriodWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    label: str = Field(min_length=1, max_length=160)
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def dates(self) -> "PeriodWrite":
        if self.end_date < self.start_date:
            raise ValueError("La fin doit suivre le début")
        return self


class PeriodRead(PeriodWrite):
    model_config = ConfigDict(from_attributes=True)
    id: UUID


class CapacityWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    hours: Decimal = Field(ge=0, max_digits=10, decimal_places=2)


class LoadRow(BaseModel):
    user_id: UUID
    name: str
    capacity: Decimal | None
    load: Decimal
    available: Decimal | None
    rate: Decimal | None
    unknown_estimates: int
    capacity_editable: bool


class StudyLoad(BaseModel):
    id: UUID
    reference: str
    title: str
    responsible: str
    park: str
    park_id: UUID
    priority: str
    status: str
    consumed: Decimal
    remaining: Decimal | None
    period_load: Decimal
    late: bool
    replanning: bool
    upcoming: bool


class ParkLoad(BaseModel):
    late: int = 0
    replanning: int = 0
    priority: str = ""
    id: UUID
    label: str
    consumed: Decimal
    remaining: Decimal
    load: Decimal
    completed: int
    total: int
    progress: Decimal


class PlanningRead(BaseModel):
    start_date: date
    end_date: date
    people: list[LoadRow]
    studies: list[StudyLoad]
    indicators: dict[str, int]
    parks: list[ParkLoad]
