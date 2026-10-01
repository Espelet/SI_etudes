"""Typed request and response contracts for document reservations, versions and validation,
including boundary validation.
"""

from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ControlWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    characteristic: str = Field(default="", max_length=500)
    expected_value: str = Field(default="", max_length=500)
    tolerance: str = Field(default="", max_length=500)
    method: str = Field(default="", max_length=1000)


class OperationWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    title: str = Field(default="", max_length=240)
    instructions: str = Field(default="", max_length=10000)
    tools: list[Annotated[str, Field(min_length=1, max_length=500)]] = Field(
        default_factory=list, max_length=100
    )
    controls: list[ControlWrite] = Field(default_factory=list, max_length=100)


class DocumentContent(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    purpose: str = Field(default="", max_length=10000)
    safety_instructions: str = Field(default="", max_length=10000)
    operations: list[OperationWrite] = Field(default_factory=list, max_length=100)
    conclusion: str = Field(default="", max_length=10000)


DocumentStatus = Literal["BROUILLON", "SOUMIS_VALIDATION", "VALIDE", "REFUSE", "DIFFUSE"]


class WorkflowWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    expected_revision: str | None = None
    expected_decisions: int = Field(ge=0)
    expected_status: DocumentStatus
    action: Literal["submit", "approve", "reject", "distribute"]
    comment: str = Field(default="", max_length=1000)


class DecisionRead(BaseModel):
    step: int = 1
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    actor_id: UUID
    actor_name: str
    action: str
    previous_status: str
    next_status: str
    comment: str
    created_at: datetime


class VersionWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    content: DocumentContent = Field(default_factory=DocumentContent)
    title: str = Field(min_length=1, max_length=240)
    description: str = Field(default="", max_length=10000)
    change_reason: str = Field(min_length=1, max_length=1000)


class ReserveWrite(VersionWrite):
    change_reason: str = Field(default="Réservation du document", min_length=1, max_length=1000)
    type_id: UUID


class NextVersionWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    content: DocumentContent = Field(default_factory=DocumentContent)
    expected_version: int = Field(ge=1)
    # Accept old clients, but the service always preserves the original metadata.
    title: str | None = Field(default=None, min_length=1, max_length=240)
    description: str | None = Field(default=None, max_length=10000)
    change_reason: str | None = Field(default=None, min_length=1, max_length=1000)


class DraftWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_revision: str = Field(min_length=64, max_length=64)
    content: DocumentContent


class VersionRead(VersionWrite):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    version: int
    revision: str = ""
    status: DocumentStatus = "BROUILLON"
    study_snapshot: dict[str, object] = Field(default_factory=dict)
    decisions: list[DecisionRead] = Field(default_factory=list)
    allowed_actions: list[str] = Field(default_factory=list)
    created_by_id: UUID
    created_at: datetime


class ReleaseWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    reason: str = Field(min_length=1, max_length=1000)


class DocumentRead(BaseModel):
    released_at: datetime | None
    release_reason: str | None
    can_release: bool
    can_edit_draft: bool = False
    can_version: bool
    id: UUID
    study_id: UUID
    type_id: UUID
    type_code: str = "GENERIC"
    type_label: str
    number: str
    reserved_by_id: UUID
    reserved_at: datetime
    versions: list[VersionRead]
