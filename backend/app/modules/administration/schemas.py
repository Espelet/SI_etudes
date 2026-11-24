"""Typed request and response contracts for administration and reference data, including boundary
validation.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.modules.vehicle_parks.models import VehicleParkPriority


class ReferenceWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    code: str = Field(min_length=1, max_length=40, pattern=r"^[A-Z0-9_-]+$")
    label: str = Field(min_length=1, max_length=160)
    is_active: bool = True
    site_id: UUID | None = None
    priority: VehicleParkPriority | None = None


class ReferenceRead(ReferenceWrite):
    id: UUID


class ReferencePage(BaseModel):
    items: list[ReferenceRead]
    total: int


class AuditRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    actor_name: str | None = None
    actor_id: UUID | None
    action: str
    resource: str
    resource_id: UUID
    before: dict[str, object] | None
    after: dict[str, object]
    created_at: datetime


class AuditPage(BaseModel):
    items: list[AuditRead]
    total: int
