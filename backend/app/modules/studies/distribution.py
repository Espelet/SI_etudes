"""Validate specialty shares and derive the fraction of study workload assigned to each
specialty.
"""

from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class StudySkillShare(BaseModel):
    model_config = ConfigDict(extra="forbid")
    skill_id: UUID
    percentage: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)


class StudyDistributionWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    shares: list[StudySkillShare] = Field(min_length=2, max_length=2)

    @model_validator(mode="after")
    def complete_distribution(self) -> "StudyDistributionWrite":
        if len({s.skill_id for s in self.shares}) != 2:
            raise ValueError("Choisir deux spécialités distinctes")
        if sum(s.percentage for s in self.shares) != Decimal(100):
            raise ValueError("La somme des pourcentages doit être exactement 100 %")
        return self


def skill_fraction(shares: list[StudySkillShare], skill: UUID | tuple[UUID, ...] | None) -> Decimal:
    if skill is None or not shares:
        return Decimal(1)
    return sum(
        (
            s.percentage / 100
            for s in shares
            if s.skill_id in (skill if isinstance(skill, tuple) else (skill,))
        ),
        Decimal(0),
    )
