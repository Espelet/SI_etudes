"""Multiple alternatives within a criterion intersect other filters without duplicating hours."""

import json
from datetime import date
from decimal import Decimal
from unittest.mock import Mock
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.core.security import Actor
from app.modules.planning.reporting import ReportingService, StudyFilters, day_capacity
from app.modules.studies.distribution import StudySkillShare, skill_fraction


def test_multiple_criteria_union_and_intersection() -> None:
    a, b, c = uuid4(), uuid4(), uuid4()
    f = StudyFilters(
        selection=json.dumps(
            {"site": [str(a), str(b)], "skill": [str(b), str(c)], "nature": ["ETO", "RAC"]}
        )
    )
    assert f.includes("site", a) and f.includes("site", b)
    assert not f.includes("site", c)
    assert f.selected_skills == (b, c)
    assert f.includes("nature", "ETO") and not f.includes("nature", "Expertise technique")
    assert StudyFilters(site=a).site == a
    service = ReportingService(Mock(), Actor(a, frozenset(), "ADMIN", "ADMIN"))
    row = Mock(site_id=c)
    assert not service.matches(row, f)


def test_multiple_specialties_sum_only_selected_shares() -> None:
    a, b, c = uuid4(), uuid4(), uuid4()
    shares = [
        StudySkillShare(skill_id=a, percentage=80),
        StudySkillShare(skill_id=b, percentage=20),
    ]
    assert skill_fraction(shares, (a, b)) == Decimal(1)
    assert skill_fraction(shares, (a, c)) == Decimal("0.8")
    assert skill_fraction(shares, a) == Decimal("0.8")
    person = Mock(active=True, months=[], daily_hours=Decimal("7.6"), specialities=shares)
    assert day_capacity(person, date(2026, 9, 28), (a, b)) == Decimal("7.6")
    assert day_capacity(person, date(2026, 9, 28), (a, c)) == Decimal("6.08")


@pytest.mark.parametrize(
    "value", ["[]", '{"site":["invalid"]}', '{"unknown":[]}', '{"nature":["invalid"]}']
)
def test_invalid_multiple_selections_are_rejected(value: str) -> None:
    with pytest.raises(ValidationError):
        StudyFilters(selection=value)
