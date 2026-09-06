from datetime import date, timedelta
from typing import cast

import pytest
from fastapi import FastAPI

from app.seed_demo import provision
from tests.integration.conftest import ApiFixture

pytestmark = pytest.mark.integration


def test_demo_is_repeatable_and_accessible_as_rp(api: ApiFixture) -> None:
    app = cast(FastAPI, api.client.app)
    with app.state.sessions() as session:
        settings = app.state.settings
        assert provision(session, settings, "central-test") == 7
        assert provision(session, settings, "central-test") == 0
    headers = {**api.headers(), "X-Test-Role": "RESPONSABLE_PROJET"}
    response = api.client.get("/api/v1/dashboard", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) == 7
    assert sum(s["requires_replanning"] for s in response.json()) == 2
    assert api.client.get("/api/v1/time-entries", headers=headers).json()["total"] == 4


def test_admin_tests_local_planning_without_profile_changes(api: ApiFixture) -> None:
    before = api.client.get("/api/v1/users/me", headers=api.headers()).json()
    assert before["site_id"] is None and before["section_id"] is None
    response = api.client.post("/api/v1/users/me/test-data", headers=api.headers())
    assert response.status_code == 200, response.text
    assert response.json() == {"created": 7}
    assert api.client.post("/api/v1/users/me/test-data", headers=api.headers()).json() == {
        "created": 0
    }
    period = api.create(
        "planning/periods",
        {
            "label": "Test admin",
            "start_date": str(date.today() - timedelta(days=30)),
            "end_date": str(date.today() + timedelta(days=60)),
        },
    )
    url = f"/api/v1/planning/periods/{period['id']}"
    for role in ("PILOTE_LOCAL",):
        headers = {**api.headers(), "X-Test-Role": role}
        result = api.client.get(f"{url}/load", headers=headers)
        assert result.status_code == 200, result.text
        assert len(result.json()["studies"]) == 7
        assert result.json()["indicators"]["bloquees"] == 1
        assert result.json()["indicators"]["nouvelles"] == 1
        assert result.json()["people"][0]["capacity_editable"]
        assert (
            api.client.put(
                f"{url}/capacities/{api.admin_id}", headers=headers, json={"hours": "8"}
            ).status_code
            == 200
        )
        assert (
            next(
                p
                for p in api.client.get(f"{url}/load", headers=headers).json()["people"]
                if p["user_id"] == api.admin_id
            )["capacity"]
            == "8.00"
        )
    after = api.client.get("/api/v1/users/me", headers=api.headers()).json()
    assert after == before
    app = cast(FastAPI, api.client.app)
    app.state.settings.role_testing_enabled = False
    assert api.client.post("/api/v1/users/me/test-data", headers=api.headers()).status_code == 403


def test_regular_user_cannot_prepare_demo(api: ApiFixture) -> None:
    api.create(
        "users",
        {
            "subject": "local-demo",
            "display_name": "Local",
            "email": "local@example.test",
            "role_code": "PILOTE_LOCAL",
        },
    )
    assert (
        api.client.post("/api/v1/users/me/test-data", headers=api.headers("local-demo")).status_code
        == 403
    )
