from datetime import UTC, date, datetime
from decimal import Decimal
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.planning.capacity_analysis import capacity_cells, monthly_diagnostics
from app.modules.planning.reporting import PersonLoad, ReportRead, ReportStudy
from app.modules.planning.site_assignment import SiteAssignmentService, SiteDemand
from app.modules.planning.workforce import Allocation, WorkforceRead
from app.modules.studies.distribution import StudySkillShare
from app.modules.studies.options import StudyOptions
from tests.integration.test_studies import payload


def fixture() -> tuple[ReportRead, list[WorkforceRead], StudyOptions]:
    ids = {
        key: {"id": uuid4()}
        for key in ("site", "section", "responsible", "park", "priority", "status", "skill")
    }
    second, other_site = uuid4(), uuid4()
    shares = [
        StudySkillShare(skill_id=ids["skill"]["id"], percentage=Decimal(80)),
        StudySkillShare(skill_id=second, percentage=Decimal(20)),
    ]
    study = ReportStudy.model_validate(
        {
            **payload(ids),
            "id": uuid4(),
            "planned_hours": "10",
            "consumed_hours": "0",
            "remaining_hours": "10",
            "created_at": datetime.now(UTC),
            "updated_at": datetime.now(UTC),
            "start_date": "2026-09-07",
            "requested_end_date": "2026-09-07",
            "planned_end_date": "2026-09-07",
            "responsible": "RP test",
            "section": "Section",
            "site": "Site A",
            "speciality": "Mécanique, Électronique",
            "park": "Parc",
            "park_priority": "P1",
            "priority": "Prioritaire",
            "status": "En cours",
            "finished": False,
            "late": False,
            "replanning": False,
            "progress": 0,
            "consumed_in_period": 0,
            "projected_hours": 10,
            "projection_start": "2026-09-07",
            "projection_end": "2026-09-07",
            "required_skill_ids": [s.skill_id for s in shares],
            "skill_distribution": shares,
        }
    )
    person = WorkforceRead(
        id=ids["responsible"]["id"],
        name="RP",
        email="rp@example.test",
        role="RESPONSABLE_PROJET",
        site_id=ids["site"]["id"],
        section_id=ids["section"]["id"],
        active=True,
        daily_hours=Decimal(5),
        months=[],
        specialities=[Allocation(skill_id=s.skill_id, percentage=s.percentage) for s in shares],
    )
    other = person.model_copy(update={"id": uuid4(), "site_id": other_site})
    people = [person, other]
    report = ReportRead(
        start_date=date(2026, 9, 7),
        end_date=date(2026, 9, 8),
        studies=[study],
        people=[
            PersonLoad(
                user_id=p.id,
                name=p.name,
                capacity=Decimal(10),
                load=Decimal(0),
                available=Decimal(10),
                rate=Decimal(0),
            )
            for p in people
        ],
        timeline=[],
        indicators={},
        consumed=Decimal(0),
        consumed_in_period=Decimal(0),
        remaining=Decimal(10),
        parks=[],
    )

    def ref(identifier: object, label: str) -> dict[str, object]:
        return {"id": identifier, "label": label, "code": uuid4().hex.upper(), "is_active": True}

    options = StudyOptions.model_validate(
        {
            "sites": [ref(person.site_id, "Site A"), ref(other_site, "Site B")],
            "sections": [],
            "parks": [{**ref(ids["park"]["id"], "Parc"), "priority": "P1"}],
            "skills": [ref(s.skill_id, f"Spécialité {i}") for i, s in enumerate(shares)],
            "priorities": [ref(ids["priority"]["id"], "Prioritaire")],
            "statuses": [],
            "people": [],
        }
    )
    return report, people, options


def test_monthly_capacity_absorbs_daily_peaks_and_respects_distribution() -> None:
    report, people, _ = fixture()
    result = monthly_diagnostics(
        capacity_cells(report, people, report.start_date, report.end_date), {}
    )
    local = [r for r in result if r.site_id == people[0].site_id]
    assert sum(r.load for r in local) == sum(r.capacity for r in local) == 10
    assert sum(r.excess_hours for r in local) == 0
    assert all(r.uncertain_studies == 0 for r in local)
    assert all(r.study_references == ["ETU-0001"] for r in local)
    report.studies[0].skill_distribution = []
    legacy = monthly_diagnostics(
        capacity_cells(report, people, report.start_date, report.end_date), {}
    )
    assert all(r.uncertain_studies == 1 for r in legacy if r.site_id == people[0].site_id)


def test_site_preview_is_read_only_and_orders_by_additional_excess() -> None:
    report, people, options = fixture()
    demand = SiteDemand(
        park_id=options.parks[0].id,
        priority_id=options.priorities[0].id,
        shares=report.studies[0].skill_distribution,
        hours=Decimal(10),
        start_date=report.start_date,
        requested_end_date=report.end_date,
    )
    session = Mock()
    service = SiteAssignmentService(
        session, Actor(uuid4(), frozenset({"steering.central"}), "PILOTE_CENTRAL", "PILOTE_CENTRAL")
    )
    with (
        patch("app.modules.planning.site_assignment.creation_options", return_value=options),
        patch("app.modules.planning.site_assignment.ReportingService.report", return_value=report),
        patch("app.modules.planning.site_assignment.WorkforceService.page", return_value=people),
        patch("app.modules.planning.site_assignment.PlanningRepository.labels", return_value={}),
        patch("app.modules.planning.site_assignment.date") as clock,
    ):
        clock.today.return_value = report.start_date
        clock.side_effect = date
        result = service.preview(demand)
        assert [c.site for c in result.candidates] == ["Site B", "Site A"]
        assert [c.additional_excess for c in result.candidates] == [0, 0]
        assert result.candidates[1].feasibility == "Déficit identifié"
        assert result.candidates[1].deadline_deficit == 10
        assert result.candidates[0].feasibility == "Capacité suffisante"
        assert result.candidates[0].deadline_deficit == 0
        report.studies[0].park_priority = "P2"
        prioritized = service.preview(demand)
        local = next(c for c in prioritized.candidates if c.site == "Site A")
        assert local.deadline_deficit == 0
        assert sum(m.hours for m in local.displacements) == 10
        assert all(
            r.load <= max(b.load, b.capacity)
            for r in local.after
            for b in local.before
            if (r.month, r.skill_id) == (b.month, b.skill_id)
        )
        report.studies[0].park_priority = "P1"
        heavy = service.preview(demand.model_copy(update={"hours": Decimal(1000)}))
        assert [c.site for c in heavy.candidates] == ["Site B", "Site A"]
        assert all(c.additional_excess == 0 for c in heavy.candidates)
        assert all(c.deadline_deficit > 0 for c in heavy.candidates)
        assert all(c.feasibility == "Déficit identifié" for c in heavy.candidates)
        assert sum(b.required for b in heavy.candidates[0].budgets) == 1000
        report.studies[0].planned_end_date = None
        incomplete = service.preview(demand)
        assert (
            next(c for c in incomplete.candidates if c.site == "Site A").feasibility
            == "Données insuffisantes"
        )
        people[1].daily_hours = Decimal(0)
        no_capacity = service.preview(demand)
        assert no_capacity.candidates[-1].missing_capacity
        report.studies[0].required_skill_ids = []
        report.studies[0].skill_distribution = []
        unclassified = service.preview(demand)
        assert next(c for c in unclassified.candidates if c.site == "Site A").uncertain_studies == 1
    assert report.studies[0].remaining_hours == 10
    session.commit.assert_not_called()
    session.add.assert_not_called()
    session.execute.assert_not_called()


def test_local_profile_cannot_preview_sites() -> None:
    report, _, options = fixture()
    demand = SiteDemand(
        park_id=options.parks[0].id,
        priority_id=options.priorities[0].id,
        shares=report.studies[0].skill_distribution,
        hours=Decimal(10),
        start_date=report.start_date,
        requested_end_date=report.end_date,
    )
    session = Mock()
    with pytest.raises(DomainError) as error:
        SiteAssignmentService(
            session, Actor(uuid4(), frozenset({"planning.manage"}), "PILOTE_LOCAL", "PILOTE_LOCAL")
        ).preview(demand)
    assert error.value.status == 403
    session.execute.assert_not_called()


def test_capacity_cannot_compensate_a_different_month_or_specialty() -> None:
    from app.modules.planning.capacity_analysis import CapacityCell

    site, skill, other = uuid4(), uuid4(), uuid4()
    result = monthly_diagnostics(
        {
            (site, skill, date(2026, 9, 7)): CapacityCell(load=Decimal(20), capacity=Decimal(10)),
            (site, skill, date(2026, 10, 7)): CapacityCell(capacity=Decimal(100)),
            (site, other, date(2026, 9, 7)): CapacityCell(capacity=Decimal(100)),
        },
        {},
    )
    assert sum(r.excess_hours for r in result) == 10
    assert result[0].month == date(2026, 9, 1)
    assert result[0].skill_id == skill
