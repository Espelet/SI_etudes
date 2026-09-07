from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.planning.review import entry_revision
from app.modules.time_tracking.models import TimeEntry
from app.modules.time_tracking.weekly import WeekCell, WeeklyTimeService, WeekWrite


def test_weekly_grid_preserves_fragments_and_audits_deletions() -> None:
    week = date(2025, 1, 6)
    actor = Actor(
        uuid4(), frozenset({"time_entries.manage"}), "RESPONSABLE_PROJET", "RESPONSABLE_PROJET"
    )
    study, category = uuid4(), uuid4()
    entries = [
        TimeEntry(
            id=uuid4(),
            user_id=actor.id,
            entry_date=week,
            hours=Decimal(hours),
            study_id=study if index < 2 else None,
            category_id=category if index == 2 else None,
            updated_at=datetime(2025, 1, 7, tzinfo=UTC),
        )
        for index, hours in enumerate(("1", "2", "4.6"))
    ]
    first_id, second_id = entries[0].id, entries[1].id
    session = Mock()
    session.delete.side_effect = entries.remove
    service = WeeklyTimeService(session, actor)
    with (
        patch("app.modules.time_tracking.weekly.lock_and_authorize"),
        patch(
            "app.modules.time_tracking.weekly.UserRepository.profile",
            return_value=Mock(daily_hours=Decimal("7.6")),
        ),
        patch.object(service.reviews, "get", return_value=None),
        patch.object(
            service.reviews, "entries", side_effect=lambda *_: [(e, "Test") for e in entries]
        ),
        patch.object(service.repo, "assigned", return_value=True),
        patch.object(service.repo, "active_category", return_value=True),
        patch.object(service.repo, "refresh_consumed") as refresh,
        patch.object(service.repo, "create") as create,
        patch("app.modules.time_tracking.weekly.AuditRepository.add") as audit,
    ):
        initial = service.read(week)
        assert initial.revision == entry_revision(actor.id, week, initial.entries)
        payload = WeekWrite(
            revision=initial.revision,
            cells=[
                WeekCell(entry_date=week, study_id=study, hours=Decimal("7.6")),
                WeekCell(entry_date=week, category_id=category, hours=Decimal(0)),
            ],
        )
        updated = service.save(week, payload)
        assert [e.id for e in entries] == [first_id, second_id]
        assert [e.hours for e in entries] == [Decimal(1), Decimal("6.6")]
        assert updated.revision != initial.revision
        assert session.commit.call_count == 1
        assert session.delete.call_count == 1
        assert audit.call_count == 2
        create.assert_not_called()
        refresh.assert_called_once_with(study)
        with pytest.raises(DomainError) as conflict:
            service.save(week, payload)
        assert conflict.value.status == 409
        assert session.commit.call_count == 1
        # Validate every cell and the final total before applying any mutation.
        excessive = payload.model_copy(
            update={
                "revision": updated.revision,
                "cells": [
                    WeekCell(entry_date=week, study_id=study, hours=Decimal(6)),
                    WeekCell(entry_date=week, category_id=category, hours=Decimal(2)),
                ],
            }
        )
        with pytest.raises(DomainError) as over:
            service.save(week, excessive)
        assert over.value.status == 422
        assert [e.hours for e in entries] == [Decimal(1), Decimal("6.6")]
        assert session.commit.call_count == 1
        for cells in (
            [payload.cells[0], payload.cells[0]],
            [WeekCell(entry_date=week + timedelta(days=5), study_id=study, hours=Decimal(1))],
        ):
            with pytest.raises(DomainError) as invalid:
                service.save(week, WeekWrite(revision=updated.revision, cells=cells))
            assert invalid.value.status == 422
        assert audit.call_count == 2


def test_week_grid_requires_permissions_and_one_valid_target() -> None:
    actor = Actor(uuid4(), frozenset(), "PILOTE_CENTRAL", "PILOTE_CENTRAL")
    with pytest.raises(DomainError) as denied:
        WeeklyTimeService(Mock(), actor).read(date(2025, 1, 6))
    assert denied.value.status == 403
    for extra in (
        {},
        {"study_id": uuid4(), "category_id": uuid4()},
        {"study_id": uuid4(), "hours": "-1"},
        {"study_id": uuid4(), "hours": "0.001"},
    ):
        with pytest.raises(ValidationError):
            WeekCell.model_validate({"entry_date": "2025-01-06", "hours": "1", **extra})
