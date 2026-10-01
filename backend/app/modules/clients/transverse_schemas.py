"""External cross-organization response contracts, excluding internal resources and workloads."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.clients.schemas import ClientStudy
from app.modules.studies.nature import StudyNature


class TransverseStudy(ClientStudy):
    organization_id: UUID
    organization: str
    alerts: list[str]


class TransversePage(BaseModel):
    items: list[TransverseStudy]
    total: int


class TransverseFilters(BaseModel):
    model_config = ConfigDict(extra="forbid")
    statuses: list[str] = Field(default_factory=list)
    parks: list[UUID] = Field(default_factory=list)
    natures: list[StudyNature] = Field(default_factory=list)
    offset: int = Field(default=0, ge=0)
    limit: int = Field(default=50, ge=1, le=200)
    organizations: list[UUID] = Field(default_factory=list)


class ExternalSelection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ids: list[UUID] = Field(min_length=1, max_length=5000)

    @field_validator("ids")
    @classmethod
    def distinct(cls, values: list[UUID]) -> list[UUID]:
        if len(values) != len(set(values)):
            raise ValueError("La sélection contient des doublons")
        return values


class ReviewRead(BaseModel):
    generated_at: datetime
    items: list[TransverseStudy]
