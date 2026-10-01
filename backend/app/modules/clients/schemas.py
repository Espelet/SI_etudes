"""Typed request and response contracts for client organizations and external studies, including
boundary validation.
"""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.modules.studies.nature import StudyNature


class ClientIntake(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=240)
    description: str = Field(min_length=1, max_length=10000)
    nature: StudyNature
    vehicle_park_id: UUID
    priority_id: UUID
    budget_code: str = Field(min_length=1, max_length=80)
    beneficiary: str = Field(min_length=1, max_length=160)
    technical_contact: str = Field(min_length=1, max_length=160)
    requested_end_date: date


class ClientMessage(BaseModel):
    comment: str
    published_at: datetime


class ClientStudy(BaseModel):
    id: UUID
    reference: str
    title: str
    description: str
    vehicle_park_id: UUID
    vehicle_park: str
    priority_id: UUID | None
    priority: str
    budget_code: str
    beneficiary: str
    technical_contact: str
    requested_end_date: date
    communicated_end_date: date | None
    nature: StudyNature | None
    status: str
    status_code: str
    created_at: datetime
    messages: list[ClientMessage]


class ClientPage(BaseModel):
    items: list[ClientStudy]
    total: int


class IntakeRead(ClientStudy):
    organization: str
    site_id: UUID | None


class IntakeQualification(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    site_id: UUID
    priority_id: UUID
    nature: StudyNature
    budget_code: str = Field(min_length=1, max_length=80)
    prescriber: str = Field(min_length=1, max_length=160)
    start_date: date


class OrganizationLink(BaseModel):
    model_config = ConfigDict(extra="forbid")
    organization_id: UUID


class ClientFilters(BaseModel):
    statuses: list[str] = Field(default_factory=list)
    parks: list[UUID] = Field(default_factory=list)
    natures: list[StudyNature] = Field(default_factory=list)
    sort: Literal["created", "deadline", "reference"] = "created"
    descending: bool = True
    offset: int = Field(default=0, ge=0)
    limit: int = Field(default=50, ge=1, le=200)
