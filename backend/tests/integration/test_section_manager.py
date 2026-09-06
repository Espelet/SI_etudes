from datetime import date

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_section_manager_combines_project_work_and_scoped_management(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    other = api.create(
        "sections", {"code": "OTHER_CHEF", "label": "Autre section", "site_id": ctx["site"]["id"]}
    )
    chef = api.create(
        "users",
        {
            "subject": "chef-test",
            "display_name": "Chef test",
            "email": "chef@example.test",
            "role_code": "CHEF_SECTION",
            "site_id": ctx["site"]["id"],
            "section_id": ctx["section"]["id"],
            "skill_ids": [ctx["skill"]["id"]],
        },
    )
    headers = api.headers("chef-test")
    permissions = api.client.get("/api/v1/users/me", headers=headers).json()["permissions"]
    assert {"studies.manage", "planning.manage", "time_entries.manage"}.issubset(permissions)
    created = api.client.post(
        "/api/v1/studies", headers=headers, json=payload(ctx, responsible_id=chef["id"])
    )
    assert created.status_code == 201, created.text
    assert (
        api.client.post(
            "/api/v1/time-entries",
            headers=headers,
            json={"study_id": created.json()["id"], "entry_date": str(date.today()), "hours": "1"},
        ).status_code
        == 201
    )
    assert len(api.client.get("/api/v1/dashboard", headers=headers).json()) == 1
    options = api.client.get("/api/v1/planning/filter-options", headers=headers).json()
    assert [s["id"] for s in options["sections"]] == [ctx["section"]["id"]]
    assert chef["id"] in {p["id"] for p in options["people"]}
    assert (
        api.client.get(
            f"/api/v1/planning/load-plan?section={other['id']}", headers=headers
        ).status_code
        == 403
    )
    assert (
        api.client.post(
            "/api/v1/studies",
            headers=headers,
            json=payload(ctx, section_id=other["id"], reference="OUT-CHEF"),
        ).status_code
        == 403
    )
