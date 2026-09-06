from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.planning.models import WeeklyReview
from app.modules.planning.review import ReviewService, ReviewWrite, week_bounds
from app.modules.planning.workforce import WorkforceRead
from app.modules.time_tracking.models import TimeEntry


def test_review_lifecycle_and_later_corrections() -> None:
    week = date(2025, 1, 6)
    user_id = uuid4()
    person = WorkforceRead(
        id=user_id,
        name="RP test",
        email="test@example.test",
        role="RESPONSABLE_PROJET",
        site_id=uuid4(),
        section_id=uuid4(),
        active=True,
        daily_hours=Decimal("7.6"),
        specialities=[],
        months=[],
    )
    entry = TimeEntry(
        id=uuid4(),
        user_id=user_id,
        entry_date=week,
        hours=Decimal(2),
        study_id=uuid4(),
        category_id=None,
        updated_at=datetime(2025, 1, 7, tzinfo=UTC),
    )
    session = Mock()
    actor = Actor(
        uuid4(),
        frozenset({"planning.manage", "time_reviews.manage"}),
        "PILOTE_LOCAL",
        "PILOTE_LOCAL",
    )
    service = ReviewService(session, actor)
    stored: list[WeeklyReview] = []
    session.add.side_effect = lambda item: (
        stored.append(item) if isinstance(item, WeeklyReview) else None
    )
    with (
        patch("app.modules.planning.review.WorkforceService.page", return_value=[person]),
        patch("app.modules.planning.review.lock_and_authorize"),
        patch.object(service.repo, "entries", return_value=[(entry, "ETU-TEST")]),
        patch.object(service.repo, "get", side_effect=lambda *_: stored[0] if stored else None),
    ):
        original = service.page(week)[0]
        assert original.total == 2 and original.daily[week] == 2
        assert original.daily[week + timedelta(days=1)] == 0
        assert original.status == "pending"
        decision = ReviewWrite(revision=original.revision, comment="Vérifié")
        confirmed = service.confirm(user_id, week, decision)
        assert confirmed.status == "reviewed"
        assert confirmed.reviewer_id == actor.id
        assert confirmed.comment == "Vérifié"
        with pytest.raises(DomainError) as duplicate:
            service.confirm(user_id, week, decision)
        assert duplicate.value.status == 409
        entry.hours = Decimal(3)
        assert service.page(week)[0].status == "changed"
        with pytest.raises(DomainError) as stale:
            service.confirm(user_id, week, decision)
        assert stale.value.status == 409
        new = ReviewWrite(revision=service.page(week)[0].revision)
        assert service.confirm(user_id, week, new).status == "reviewed"
        assert session.commit.call_count == 2


def test_week_bounds_and_permissions() -> None:
    with pytest.raises(DomainError):
        week_bounds(date(2025, 1, 7))
    actor = Actor(uuid4(), frozenset(), "RESPONSABLE_PROJET", "RESPONSABLE_PROJET")
    with pytest.raises(DomainError) as forbidden:
        ReviewService(Mock(), actor).page(date(2025, 1, 6))
    assert forbidden.value.status == 403
