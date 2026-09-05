from datetime import date

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_pointage_correction_dashboard_and_permissions(api: ApiFixture) -> None:
    context = create_study_context(api)
    study = api.create("studies", payload(context, planned_hours="2"))
    headers = api.headers("rp-studies")
    data = {"entry_date": date.today().isoformat(), "hours": "3", "study_id": study["id"]}
    response = api.client.post("/api/v1/time-entries", headers=headers, json=data)
    assert response.status_code == 201, response.text
    entry = response.json()
    dashboard = api.client.get("/api/v1/dashboard", headers=headers).json()[0]
    assert dashboard["consumed_hours"] == "3.00"
    assert dashboard["remaining_hours"] == "-1.00"
    assert dashboard["requires_replanning"]
    assert dashboard["vehicle_park"] == "Parc études"
    category = api.client.get("/api/v1/activity-categories", headers=headers).json()["items"][0]
    correction = {**data, "study_id": None, "category_id": category["id"], "hours": "1"}
    response = api.client.put(
        f"/api/v1/time-entries/{entry['id']}", headers=headers, json=correction
    )
    assert response.status_code == 200, response.text
    assert (
        api.client.get("/api/v1/dashboard", headers=headers).json()[0]["consumed_hours"] == "0.00"
    )
    assert api.client.get("/api/v1/time-entries", headers=headers).json()["total"] == 1
    assert (
        api.client.post(
            "/api/v1/time-entries", headers=headers, json={**correction, "hours": "24"}
        ).status_code
        == 422
    )
    assert api.client.get("/api/v1/dashboard", headers=api.headers()).status_code == 403
    assert (
        api.client.post(
            "/api/v1/time-entries", headers=headers, json={**data, "category_id": category["id"]}
        ).status_code
        == 422
    )
