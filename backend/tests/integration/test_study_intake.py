import re
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from alembic.config import Config
from sqlalchemy import delete
from sqlalchemy.orm import Session

from alembic import command
from app.core.config import Settings
from app.db.session import build_engine
from app.modules.studies.models import StudyReferenceCounter
from app.modules.studies.repository import StudyRepository
from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_month_counter_serializes_concurrent_allocations(database_settings: Settings) -> None:
    command.upgrade(Config("alembic.ini"), "head")
    engine = build_engine(database_settings)
    month = "T" + uuid4().hex[:6]

    def allocate(_: int) -> int:
        with Session(engine) as session, session.begin():
            return StudyRepository(session).next_reference_number(month)

    try:
        with ThreadPoolExecutor(max_workers=4) as pool:
            assert sorted(pool.map(allocate, range(12))) == list(range(1, 13))
    finally:
        with Session(engine) as session, session.begin():
            session.execute(
                delete(StudyReferenceCounter).where(StudyReferenceCounter.month == month)
            )
        engine.dispose()


def test_central_intake_local_assignment_and_rp_planning(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    for subject, role in (("intake-central", "PILOTE_CENTRAL"), ("intake-local", "PILOTE_LOCAL")):
        api.create(
            "users",
            {
                "subject": subject,
                "display_name": subject,
                "email": f"{subject}@example.test",
                "role_code": role,
                "site_id": ctx["site"]["id"],
                "section_id": ctx["section"]["id"],
                "skill_ids": [],
            },
        )
    need = payload(ctx, reference="", section_id=None, responsible_id=None)
    response = api.client.post("/api/v1/studies", headers=api.headers("intake-central"), json=need)
    assert response.status_code == 201, response.text
    study = response.json()
    assert re.fullmatch(r"\d{4}-\d{2}-\d{4}", study["reference"])
    assert study["section_id"] is None and study["responsible_id"] is None
    other = api.client.post("/api/v1/studies", headers=api.headers("intake-central"), json=need)
    assert other.status_code == 201
    assert other.json()["reference"] != study["reference"]
    path = f"/api/v1/studies/{study['id']}"
    assignment = {"section_id": ctx["section"]["id"], "responsible_id": ctx["responsible"]["id"]}
    assert (
        api.client.put(
            path + "/assignment", headers=api.headers("intake-central"), json=assignment
        ).status_code
        == 403
    )
    assert api.client.get(path, headers=api.headers("rp-studies")).status_code == 403
    # Unassigned studies must remain in the local and central live portfolios.
    report = api.client.get("/api/v1/planning/load-plan", headers=api.headers("intake-local"))
    assert report.status_code == 200, report.text
    assert any(s["id"] == study["id"] for s in report.json()["studies"])
    portfolio = api.client.get(
        "/api/v1/planning/overview?start_date=2050-01-01&end_date=2050-01-01"
        "&portfolio=true&finished=false",
        headers=api.headers("intake-local"),
    )
    assert portfolio.status_code == 200, portfolio.text
    assert any(s["id"] == study["id"] for s in portfolio.json()["studies"])
    completed = api.client.get(
        "/api/v1/planning/overview?start_date=2050-01-01&end_date=2050-01-01"
        "&portfolio=true&finished=true",
        headers=api.headers("intake-local"),
    )
    assert completed.status_code == 200
    assert not any(s["id"] == study["id"] for s in completed.json()["studies"])
    # The central must validate before local assignment.
    assert (
        api.client.put(
            path + "/assignment", headers=api.headers("intake-local"), json=assignment
        ).status_code
        == 422
    )
    validated = api.client.put(
        path + "/lifecycle", headers=api.headers("intake-central"), json={"action": "validate"}
    )
    assert validated.status_code == 200
    assigned = api.client.put(
        path + "/assignment", headers=api.headers("intake-local"), json=assignment
    )
    assert assigned.status_code == 200, assigned.text
    planning = {"planned_hours": "120", "planned_end_date": "2027-10-04"}
    assert (
        api.client.put(
            path + "/planning", headers=api.headers("intake-local"), json=planning
        ).status_code
        == 403
    )
    proposed = api.client.put(path + "/planning", headers=api.headers("rp-studies"), json=planning)
    assert proposed.status_code == 200, proposed.text
    assert proposed.json()["planned_hours"] is None
    assert proposed.json()["workflow_stage"] == "section"
    assert proposed.json()["reference"] == study["reference"]
    assert (
        api.client.put(
            path + "/lifecycle", headers=api.headers("intake-local"), json={"action": "complete"}
        ).status_code
        == 403
    )
