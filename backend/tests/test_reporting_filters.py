from datetime import UTC, date, datetime
from decimal import Decimal
from unittest.mock import Mock
from uuid import uuid4

from app.core.security import Actor
from app.modules.planning.reporting import ReportingService, ReportStudy, StudyFilters
from app.modules.studies.nature import StudyNature


def test_deadline_filters_keep_missing_plans_distinct_from_requested_dates() -> None:
    service = ReportingService(Mock(), Actor(uuid4(), frozenset(), "ADMIN", "ADMIN"))
    row = ReportStudy.model_construct(
        id=uuid4(),
        vehicle_park_id=uuid4(),
        nature=StudyNature.ETO,
        created_at=datetime.now(UTC),
        updated_at=datetime.now(UTC),
        responsible="RP",
        section="Section",
        site="Site",
        speciality="Mécanique",
        park="Parc",
        park_priority="P1",
        priority="P1",
        status="Ouvert",
        finished=False,
        late=False,
        replanning=False,
        progress=None,
        consumed_in_period=Decimal(0),
        reference="TEST",
        title="Test",
        description="Besoin",
        client="Client",
        beneficiary="Atelier",
        prescriber="Pilote",
        technical_contact="RP",
        budget_code="TEST",
        start_date=date(2028, 1, 1),
        requested_end_date=date(2028, 2, 29),
        planned_end_date=None,
        planned_hours=None,
        consumed_hours=Decimal(0),
        remaining_hours=None,
    )
    assert service.matches(
        row, StudyFilters(due_after=date(2028, 2, 1), due_before=date(2028, 2, 29))
    )
    assert not service.matches(
        row, StudyFilters(deadline_basis="planned", due_after=date(2028, 2, 1))
    )
    assert service.matches(row, StudyFilters(deadline_basis="planned", due_missing=True))
    row.planned_end_date = date(2028, 3, 15)
    assert not service.matches(row, StudyFilters(due_before=date(2028, 2, 29)))
    assert service.matches(
        row, StudyFilters(deadline_basis="requested", due_before=date(2028, 2, 29))
    )
    assert not service.matches(row, StudyFilters(deadline_basis="planned", due_missing=True))
    assert service.matches(
        row,
        StudyFilters(
            deadline_basis="planned", due_after=date(2028, 3, 15), due_before=date(2028, 3, 15)
        ),
    )
