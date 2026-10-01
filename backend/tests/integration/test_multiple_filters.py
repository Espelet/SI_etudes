"""HTTP coverage of multiple filter choices and their organization scope."""

import json

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_multiple_site_selection_is_scoped_and_does_not_duplicate_studies(api: ApiFixture) -> None:
    context = create_study_context(api)
    first = api.create("studies", payload(context))
    other = api.create("sites", {"code": "MULTI_OTHER", "label": "Autre site"})
    second = api.create(
        "studies", payload(context, site_id=other["id"], section_id=None, responsible_id=None)
    )
    params = {
        "portfolio": "true",
        "start_date": "2026-09-28",
        "end_date": "2026-09-28",
        "selection": json.dumps({"site": [context["site"]["id"], other["id"]]}),
    }
    response = api.client.get(
        "/api/v1/planning/central/overview", params=params, headers=api.headers()
    )
    assert response.status_code == 200, response.text
    assert {s["id"] for s in response.json()["studies"]} == {first["id"], second["id"]}
    assert len(response.json()["studies"]) == 2
    api.create(
        "users",
        {
            "subject": "multi-local",
            "display_name": "Pilote local fictif",
            "email": "local@example.test",
            "role_code": "PILOTE_LOCAL",
            "site_id": context["site"]["id"],
            "skill_ids": [],
        },
    )
    assert (
        api.client.get(
            "/api/v1/planning/overview", params=params, headers=api.headers("multi-local")
        ).status_code
        == 403
    )
    bad = {**params, "selection": '{"site":["invalid"]}'}
    assert (
        api.client.get(
            "/api/v1/planning/central/overview", params=bad, headers=api.headers()
        ).status_code
        == 422
    )
