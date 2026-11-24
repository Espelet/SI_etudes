"""Typed request and response contracts for users, roles and permissions, including boundary
validation.
"""

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class UserWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    subject: str = Field(min_length=1, max_length=255)
    display_name: str = Field(min_length=1, max_length=160)
    email: str = Field(min_length=3, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    is_active: bool = True
    role_code: str = Field(min_length=1, max_length=40)
    site_id: UUID | None = None
    section_id: UUID | None = None
    organization_id: UUID | None = None
    skill_ids: list[UUID] = Field(default_factory=list, max_length=2)

    @field_validator("skill_ids")
    @classmethod
    def distinct_skills(cls, value: list[UUID]) -> list[UUID]:
        if len(set(value)) != len(value):
            raise ValueError("Une compétence ne peut être attribuée deux fois")
        return value


class UserRead(UserWrite):
    # Preserve readability of legacy profiles; edits must obey the new maximum.
    skill_ids: list[UUID] = Field(default_factory=list)
    id: UUID
    issuer: str


class RoleRead(BaseModel):
    code: str
    label: str


class MeRead(UserRead):
    permissions: list[str]
    actual_role_code: str
    effective_role_code: str
    role_testing_enabled: bool
    testable_roles: list[RoleRead]


class UserPage(BaseModel):
    items: list[UserRead]
    total: int
