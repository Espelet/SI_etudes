import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_admin_and_central_separation_and_multisite_reporting(api: ApiFixture) -> None:
    me = api.client.get("/api/v1/users/me", headers=api.headers()).json()
    assert me["role_code"] == "ADMIN"
    api.create(
        "users",
        {
            "subject": "central-steering",
            "display_name": "Pilote central",
            "email": "central-steering@example.test",
            "role_code": "PILOTE_CENTRAL",
        },
    )
    central = api.headers("central-steering")
    permissions = api.client.get("/api/v1/users/me", headers=central).json()["permissions"]
    assert not {"workforce.manage", "assignments.manage", "time_reviews.manage"} & set(permissions)
    for path in (
        "planning/team",
        "planning/weekly-reviews?week=2026-09-07",
        "planning/assignment-studies",
    ):
        assert api.client.get(f"/api/v1/{path}", headers=central).status_code == 403
    for path in ("users", "roles", "audit-logs"):
        assert api.client.get(f"/api/v1/{path}", headers=central).status_code == 403
    assert (
        api.client.post(
            "/api/v1/sites", headers=central, json={"code": "NO", "label": "Refus"}
        ).status_code
        == 403
    )
    assert api.client.post("/api/v1/users/me/test-data", headers=central).status_code == 403
    assert (
        api.client.get("/api/v1/users/me", headers={**central, "X-Test-Role": "ADMIN"}).status_code
        == 403
    )
    ctx = create_study_context(api)
    study = api.create("studies", payload(ctx))
    other_site = api.create("sites", {"code": "CENTRAL_OTHER", "label": "Autre site"})
    other_section = api.create(
        "sections",
        {"code": "CENTRAL_SECTION", "label": "Autre section", "site_id": other_site["id"]},
    )
    other_rp = api.create(
        "users",
        {
            "subject": "central-other-rp",
            "display_name": "Autre RP",
            "email": "other-rp@example.test",
            "role_code": "RESPONSABLE_PROJET",
            "site_id": other_site["id"],
            "section_id": other_section["id"],
        },
    )
    other_payload = {
        **payload(ctx),
        "reference": "CENTRAL-OTHER",
        "site_id": other_site["id"],
        "section_id": other_section["id"],
        "responsible_id": other_rp["id"],
        "required_skill_ids": [],
    }
    other_study = api.create("studies", other_payload)
    start, end = study["start_date"], study["requested_end_date"]
    endpoint = f"/api/v1/planning/central/overview?start_date={start}&end_date={end}"
    response = api.client.get(endpoint, headers=central)
    assert response.status_code == 200, response.text
    result = response.json()
    assert study["id"] in {s["id"] for s in result["studies"]}
    assert {g["id"] for g in result["sites"]} == {ctx["site"]["id"], other_site["id"]}
    assert {s["id"] for s in result["studies"]} == {study["id"], other_study["id"]}
    filtered = api.client.get(endpoint + "&site=" + other_site["id"], headers=central).json()
    assert [s["id"] for s in filtered["studies"]] == [other_study["id"]]
    assert result["economic_gains"] is None
    assert api.client.get(endpoint, headers=api.headers("rp-studies")).status_code == 403
    assert (
        api.client.get(f"/api/v1/studies/{study['id']}/documents", headers=central).status_code
        == 403
    )
    simulated = {**api.headers(), "X-Test-Role": "PILOTE_CENTRAL"}
    assert api.client.get(endpoint, headers=simulated).status_code == 200
    assert api.client.get("/api/v1/users", headers=simulated).status_code == 403
    assert api.client.get("/api/v1/planning/central/load-plan", headers=central).status_code == 200
