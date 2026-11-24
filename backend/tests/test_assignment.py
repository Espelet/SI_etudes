from datetime import UTC, date, datetime
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import Mock, patch
from uuid import uuid4

from app.core.security import Actor
from app.modules.planning.assignment import AssignmentParameters, AssignmentService
from app.modules.planning.workforce import Allocation, MonthRead, WorkforceRead
from app.modules.sites.models import Section
from app.modules.studies.models import StudyPriority
from app.modules.vehicle_parks.models import VehiclePark, VehicleParkPriority


def test_monthly_capacity_skills_existing_load_and_read_only_recommendation() -> None:
    site, section, skill, owner, study_id = (uuid4() for _ in range(5))
    monday = date(2030, 1, 7)
    friday = date(2030, 1, 11)
    person = WorkforceRead(
        id=owner,
        name="RP",
        email="rp@example.test",
        role="RESPONSABLE_PROJET",
        site_id=site,
        section_id=section,
        active=True,
        daily_hours=Decimal("7.6"),
        specialities=[Allocation(skill_id=skill, percentage=Decimal(80))],
        months=[MonthRead(month=date(2030, 1, 1), percentage=Decimal(50))],
    )
    target = SimpleNamespace(
        id=study_id,
        site_id=site,
        section_id=section,
        required_skill_ids=[skill],
        remaining_hours=Decimal(10),
        planned_hours=Decimal(10),
        consumed_hours=Decimal(0),
        start_date=monday,
        planned_end_date=None,
        requested_end_date=friday,
        responsible_id=owner,
        reference="TEST",
        title="Étude",
        updated_at=datetime.now(UTC),
    )
    existing = SimpleNamespace(
        id=uuid4(),
        start_date=monday,
        planned_end_date=None,
        requested_end_date=friday,
        planned_hours=Decimal(10),
        consumed_hours=Decimal(5),
    )
    park = VehiclePark(id=uuid4(), label="Parc", priority=VehicleParkPriority.P0)
    priority = StudyPriority(id=uuid4(), rank=30, label="Haute", is_active=True)
    status = SimpleNamespace(code="EN_COURS")
    session = Mock()
    service = AssignmentService(
        session,
        Actor(
            uuid4(),
            frozenset({"studies.manage", "planning.manage", "assignments.manage"}),
            "ADMIN",
            "ADMIN",
        ),
    )
    with (
        patch("app.modules.planning.assignment.StudyService.get", return_value=target),
        patch("app.modules.planning.assignment.WorkforceService.page", return_value=[person]),
        patch(
            "app.modules.planning.assignment.ReferenceRepository.get",
            return_value=Section(
                id=section, site_id=site, is_active=True, code="S", label="Section"
            ),
        ),
        patch.object(
            service.planning,
            "studies",
            return_value=[
                (target, person, park, priority, status),
                (existing, person, park, priority, status),
            ],
        ),
        patch.object(service.planning, "labels", return_value={skill: "Mécanique"}),
        patch.object(service.studies, "priorities", return_value=[priority]),
        patch.object(service.studies, "responsible_is_valid", return_value=True),
    ):
        result = service.recommend(study_id)
        candidate = result.candidates[0]
        # Five weekdays at 7.6 h × 50% monthly × 80% speciality = 15.2 h.
        assert candidate.capacity == Decimal("15.20")
        assert candidate.existing_load == Decimal("5.00")
        assert candidate.available_after == Decimal("0.20")
        assert candidate.projected_finish == friday
        assert candidate.park_studies == 1  # Target is never double-counted.
        assert candidate.eligible
        assert candidate.capacity_score == 40
        assert service.recommend(study_id).revision == result.revision
        parameters = AssignmentParameters(
            site_id=site,
            vehicle_park_id=park.id,
            priority_id=uuid4(),
            park_priority="P0",
            required_skill_ids=[skill],
            planned_hours=Decimal(10),
            start_date=monday,
            requested_end_date=friday,
        )
        simulated = service.calculate(parameters, park, priority)
        assert simulated.study_id is None
        # A new demand excludes no existing study: both current loads count.
        assert simulated.candidates[0].existing_load == Decimal("15.00")
        assert simulated.candidates[0].available_after == Decimal("-9.80")
        park.priority = VehicleParkPriority.P6
        less_urgent = service.recommend(study_id)
        assert less_urgent.capacity_weight < result.capacity_weight
        assert less_urgent.park_weight > result.park_weight
        park.priority = VehicleParkPriority.P0
        person.months[0].percentage = Decimal(0)
        unavailable = service.recommend(study_id)
        assert unavailable.revision != result.revision
        assert unavailable.candidates[0].projected_finish is None
        assert unavailable.candidates[0].capacity_score == 0
        person.specialities = []
        assert not service.recommend(study_id).candidates[0].eligible
    session.commit.assert_not_called()
    session.add.assert_not_called()
