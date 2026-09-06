from datetime import date, timedelta

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_site_preview_does_not_write_and_scenario_routes_are_removed(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    skill = api.create("skills", {"code": "SITE_PREVIEW", "label": "Autre spécialité"})
    api.create(
        "users",
        {
            "subject": "site-central",
            "display_name": "Central test",
            "email": "site-central@example.test",
            "role_code": "PILOTE_CENTRAL",
        },
    )
    today = date.today()
    created = api.client.post(
        "/api/v1/studies",
        headers=api.headers(),
        json=payload(
            ctx,
            planned_hours="20",
            start_date=str(today),
            requested_end_date=str(today + timedelta(days=30)),
        ),
    )
    assert created.status_code == 201, created.text
    before = api.client.get("/api/v1/studies", headers=api.headers()).json()
    demand = {
        "park_id": ctx["park"]["id"],
        "priority_id": ctx["priority"]["id"],
        "hours": "10",
        "start_date": str(today),
        "requested_end_date": str(today + timedelta(days=10)),
        "shares": [
            {"skill_id": ctx["skill"]["id"], "percentage": 80},
            {"skill_id": skill["id"], "percentage": 20},
        ],
    }
    url = "/api/v1/planning/central/site-preview"
    assert api.client.post(url, headers=api.headers("rp-studies"), json=demand).status_code == 403
    for _ in range(2):
        response = api.client.post(url, headers=api.headers("site-central"), json=demand)
        assert response.status_code == 200, response.text
        assert response.json()["candidates"]
    assert api.client.get("/api/v1/studies", headers=api.headers()).json() == before
    for path in ("/simulation/scenarios", "/simulation/preview"):
        assert api.client.post("/api/v1" + path, headers=api.headers(), json={}).status_code == 404
