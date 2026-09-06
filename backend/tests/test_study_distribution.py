from decimal import Decimal
from unittest.mock import Mock
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.studies.distribution import StudyDistributionWrite, skill_fraction
from app.modules.studies.service import StudyService


@pytest.mark.parametrize("percentages", [(80, 10), (80, 30), (-1, 101), (100,), (50, 25, 25)])
def test_distribution_requires_two_shares_totaling_100(percentages: tuple[int, ...]) -> None:
    with pytest.raises(ValidationError):
        StudyDistributionWrite.model_validate(
            {"shares": [{"skill_id": str(uuid4()), "percentage": p} for p in percentages]}
        )


def test_distribution_uses_remaining_hours_without_duplicate_skill() -> None:
    first, second = uuid4(), uuid4()
    payload = StudyDistributionWrite.model_validate(
        {
            "shares": [
                {"skill_id": first, "percentage": "80"},
                {"skill_id": second, "percentage": "20"},
            ]
        }
    )
    assert Decimal(120) * skill_fraction(payload.shares, first) == 96
    assert Decimal(100) * skill_fraction(payload.shares, first) == 80
    assert Decimal(100) * skill_fraction(payload.shares, second) == 20
    assert skill_fraction(payload.shares, uuid4()) == 0
    with pytest.raises(ValidationError):
        StudyDistributionWrite.model_validate(
            {
                "shares": [
                    {"skill_id": first, "percentage": 50},
                    {"skill_id": first, "percentage": 50},
                ]
            }
        )


@pytest.mark.parametrize("role", ["PILOTE_CENTRAL", "RESPONSABLE_PROJET", "OPERATEUR_ATELIER"])
def test_distribution_permission_is_checked_before_reading_study(role: str) -> None:
    session = Mock()
    actor = Actor(uuid4(), frozenset({"studies.manage"}), role, role)
    payload = StudyDistributionWrite.model_validate(
        {
            "shares": [
                {"skill_id": uuid4(), "percentage": 80},
                {"skill_id": uuid4(), "percentage": 20},
            ]
        }
    )
    with pytest.raises(DomainError) as error:
        StudyService(session, actor).distribute(uuid4(), payload)
    assert error.value.status == 403
    session.execute.assert_not_called()
    session.commit.assert_not_called()
