from datetime import UTC, date, datetime
from decimal import Decimal
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.planning.central import CentralService
from app.modules.planning.reporting import PersonLoad, ReportRead, ReportStudy, StudyFilters
from app.modules.planning.workforce import Allocation, WorkforceRead


def test_central_permission_precedes_data_access() -> None:
    for role in ("PILOTE_LOCAL", "CHEF_SECTION", "RESPONSABLE_PROJET"):
        service = CentralService(Mock(), Actor(uuid4(), frozenset({"planning.manage"}), role, role))
        with patch("app.modules.planning.central.ReportingService.report") as report:
            with pytest.raises(DomainError) as error:
                service.report(StudyFilters())
        assert error.value.status == 403
        report.assert_not_called()


@pytest.mark.parametrize("with_study", [False, True])
@pytest.mark.parametrize("multiple_skills", [False, True])
def test_central_includes_capacity_sites_without_studies_and_skill_shares(
    with_study: bool, multiple_skills: bool
) -> None:
    user, site, skill = uuid4(), uuid4(), uuid4()
    person = WorkforceRead(
        id=user,
        name="RP test",
        email="rp@example.test",
        role="RESPONSABLE_PROJET",
        site_id=site,
        section_id=None,
        active=True,
        daily_hours=Decimal("7.6"),
        specialities=[Allocation(skill_id=skill, percentage=Decimal(80))],
        months=[],
    )
    report = ReportRead(
        start_date=date(2026, 9, 7),
        end_date=date(2026, 9, 11),
        studies=[],
        people=[
            PersonLoad(
                user_id=user,
                name="RP test",
                capacity=Decimal(38),
                load=Decimal(0),
                available=Decimal(38),
                rate=Decimal(0),
            )
        ],
        timeline=[],
        indicators={},
        consumed=Decimal(0),
        consumed_in_period=Decimal(0),
        remaining=Decimal(0),
        parks=[],
    )
    if with_study:
        from tests.integration.test_studies import payload

        context = {
            key: {"id": uuid4()}
            for key in ("park", "priority", "status", "site", "section", "responsible", "skill")
        }
        context["site"]["id"], context["responsible"]["id"], context["skill"]["id"] = (
            site,
            user,
            skill,
        )
        study = ReportStudy.model_validate(
            {
                **payload(context),
                "id": uuid4(),
                "planned_hours": "50",
                "consumed_hours": "10",
                "remaining_hours": "40",
                "created_at": datetime.now(UTC),
                "updated_at": datetime.now(UTC),
                "responsible": "RP test",
                "section": "Section test",
                "site": "Site test",
                "speciality": "Mécanique",
                "park": "Parc test",
                "park_priority": "P1",
                "priority": "Normale",
                "status": "En cours",
                "finished": False,
                "late": True,
                "replanning": True,
                "progress": "20",
                "consumed_in_period": "10",
                "projected_hours": "40",
            }
        )
        from app.modules.studies.nature import StudyNature

        study.nature = StudyNature.ETO
        if multiple_skills:
            study.required_skill_ids.append(uuid4())
        report.studies = [study]
        report.people[0].load = Decimal(40)
    other_site = uuid4()
    other = person.model_copy(update={"id": uuid4(), "site_id": other_site})
    report.people.append(
        PersonLoad(
            user_id=other.id,
            name="Autre RP",
            capacity=Decimal(38),
            load=Decimal(0),
            available=Decimal(38),
            rate=Decimal(0),
        )
    )
    service = CentralService(
        Mock(), Actor(uuid4(), frozenset({"steering.central"}), "PILOTE_CENTRAL", "PILOTE_CENTRAL")
    )
    with (
        patch("app.modules.planning.central.ReportingService.report", return_value=report),
        patch(
            "app.modules.planning.central.PlanningRepository.labels",
            return_value={site: "Site test", other_site: "Site vide", skill: "Mécanique"},
        ),
        patch("app.modules.planning.central.WorkforceService.page", return_value=[person, other]),
    ):
        result = service.report(StudyFilters())
    assert result.capacity == 76
    assert result.sites[0].capacity == 38
    assert result.sites[0].studies == int(with_study)
    assert result.sites[0].late == int(with_study)
    assert result.sites[0].overload == (Decimal(2) if with_study else Decimal(0))
    assert next(g for g in result.specialities if g.label == "Mécanique").overload == 0
    assert result.overloaded_people == int(with_study)
    assert next(g for g in result.specialities if g.label == "Mécanique").capacity == Decimal(
        "60.80"
    )
    local = next(
        g for g in result.site_specialities if g.site_id == str(site) and g.label == "Mécanique"
    )
    assert local.capacity == Decimal("30.40")
    assert local.overload == (Decimal("9.60") if with_study else Decimal(0))
    assert local.uncertain_studies == int(with_study and multiple_skills)
    if with_study:
        assert result.site_parks[0].load == 40
        assert result.site_natures[0].label == "ETO"
        assert result.site_natures[0].load == 40
    assert result.economic_gains is None and result.on_time_delivery_rate is None
    if with_study and multiple_skills:
        from app.modules.studies.distribution import StudySkillShare

        study.skill_distribution = [
            StudySkillShare(skill_id=study.required_skill_ids[0], percentage=Decimal(80)),
            StudySkillShare(skill_id=study.required_skill_ids[1], percentage=Decimal(20)),
        ]
        with (
            patch("app.modules.planning.central.ReportingService.report", return_value=report),
            patch(
                "app.modules.planning.central.PlanningRepository.labels",
                return_value={site: "Site test", skill: "Mécanique"},
            ),
            patch(
                "app.modules.planning.central.WorkforceService.page", return_value=[person, other]
            ),
        ):
            distributed = service.report(StudyFilters())
            rows = [g for g in distributed.site_specialities if g.site_id == str(site)]
            assert sum(g.load for g in rows) == 40
            mechanical = next(g for g in rows if g.label == "Mécanique")
            assert mechanical.load == 32
            assert mechanical.overload == Decimal("1.60")
            assert mechanical.uncertain_studies == 0
            study.projected_hours = Decimal(32)
            filtered = service.report(StudyFilters(skill=skill))
            assert next(g for g in filtered.site_specialities if g.site_id == str(site)).load == 32


def test_central_cannot_access_local_assignment_or_weekly_review() -> None:
    from app.modules.planning.assignment import AssignmentService
    from app.modules.planning.review import ReviewService

    actor = Actor(
        uuid4(),
        frozenset({"planning.manage", "studies.manage", "steering.central"}),
        "PILOTE_CENTRAL",
        "PILOTE_CENTRAL",
    )
    session = Mock()
    with pytest.raises(DomainError) as assignment:
        AssignmentService(session, actor).studies_list()
    assert assignment.value.status == 403
    with pytest.raises(DomainError) as review:
        ReviewService(session, actor).page(date(2026, 9, 7))
    assert review.value.status == 403
    session.execute.assert_not_called()
