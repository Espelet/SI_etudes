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


def test_week_grid_is_atomic_and_detects_conflicts(api: ApiFixture) -> None:
    from datetime import timedelta

    context = create_study_context(api)
    study = api.create("studies", payload(context))
    headers = api.headers("rp-studies")
    week = date.today() - timedelta(days=date.today().weekday() + 7)
    url = f"/api/v1/time-week?week={week}"
    category = api.client.get("/api/v1/activity-categories", headers=headers).json()["items"][0]
    # Two historical fragments in one cell must not double-count on correction.
    for hours in ("1", "2"):
        result = api.client.post(
            "/api/v1/time-entries",
            headers=headers,
            json={"entry_date": str(week), "study_id": study["id"], "hours": hours},
        )
        assert result.status_code == 201, result.text
    baseline = api.client.get(url, headers=headers).json()
    assert len(baseline["entries"]) == 2
    cells = [
        {"entry_date": str(week), "study_id": study["id"], "hours": "4.60"},
        {"entry_date": str(week), "category_id": category["id"], "hours": "3"},
    ]
    saved = api.client.put(
        url, headers=headers, json={"revision": baseline["revision"], "cells": cells}
    )
    assert saved.status_code == 200, saved.text
    assert len(saved.json()["entries"]) == 3
    assert (
        api.client.get("/api/v1/dashboard", headers=headers).json()[0]["consumed_hours"] == "4.60"
    )
    assert (
        api.client.put(
            url, headers=headers, json={"revision": baseline["revision"], "cells": cells}
        ).status_code
        == 409
    )
    baseline = saved.json()
    invalid = [{**cells[0], "hours": "5"}, {**cells[1], "hours": "4"}]
    assert (
        api.client.put(
            url, headers=headers, json={"revision": baseline["revision"], "cells": invalid}
        ).status_code
        == 422
    )
    assert api.client.get(url, headers=headers).json()["revision"] == baseline["revision"]
    # Final total matters: increase first cell while decreasing the second, atomically.
    updated = api.client.put(
        url,
        headers=headers,
        json={
            "revision": baseline["revision"],
            "cells": [{**cells[0], "hours": "7.6"}, {**cells[1], "hours": "0"}],
        },
    )
    assert updated.status_code == 200, updated.text
    assert all(e["category_id"] is None for e in updated.json()["entries"])
    assert api.client.get(url, headers=api.headers()).status_code == 403
    filtered = api.client.get(
        f"/api/v1/time-entries?start_date={week + timedelta(days=1)}"
        f"&end_date={week + timedelta(days=4)}",
        headers=headers,
    )
    assert filtered.json()["total"] == 0
    assert (
        api.client.get(
            f"/api/v1/time-summary?start_date={week}&end_date={week}", headers=headers
        ).json()["Études"]
        == "7.60"
    )
