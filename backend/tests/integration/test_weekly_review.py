from datetime import date, timedelta

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_local_filters_and_weekly_control(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    study = api.create("studies", payload(ctx))
    api.create(
        "users",
        {
            "subject": "local-week",
            "display_name": "Pilote local",
            "email": "local@example.test",
            "role_code": "PILOTE_LOCAL",
            "site_id": ctx["site"]["id"],
        },
    )
    outside = api.create("sites", {"code": "OTHER_WEEK", "label": "Autre site"})
    other_section = api.create(
        "sections", {"code": "OTHER_SECTION", "label": "Autre section", "site_id": outside["id"]}
    )
    outsider = api.create(
        "users",
        {
            "subject": "outside-week",
            "display_name": "Autre RP",
            "email": "other@example.test",
            "role_code": "RESPONSABLE_PROJET",
            "site_id": outside["id"],
            "section_id": other_section["id"],
        },
    )
    headers = api.headers("local-week")
    options = api.client.get("/api/v1/planning/filter-options", headers=headers).json()
    assert [s["id"] for s in options["sites"]] == [ctx["site"]["id"]]
    assert [s["id"] for s in options["sections"]] == [ctx["section"]["id"]]
    assert [p["id"] for p in options["people"]] == [ctx["responsible"]["id"]]
    for key, value in (
        ("site", outside["id"]),
        ("section", other_section["id"]),
        ("responsible", outsider["id"]),
    ):
        assert (
            api.client.get(f"/api/v1/planning/load-plan?{key}={value}", headers=headers).status_code
            == 403
        )
    today = date.today()
    week = today - timedelta(days=today.weekday() + 7)
    entry = api.client.post(
        "/api/v1/time-entries",
        headers=api.headers("rp-studies"),
        json={"entry_date": str(week), "hours": "2", "study_id": study["id"]},
    )
    assert entry.status_code == 201, entry.text
    url = f"/api/v1/planning/weekly-reviews?week={week}"
    rows = api.client.get(url, headers=headers).json()
    assert len(rows) == 1 and rows[0]["total"] == "2.00"
    assert rows[0]["status"] == "pending"
    decision = {"revision": rows[0]["revision"], "comment": "Contrôle hebdomadaire"}
    confirm = f"/api/v1/planning/weekly-reviews/{ctx['responsible']['id']}/{week}"
    approved = api.client.post(confirm, headers=headers, json=decision)
    assert approved.status_code == 200, approved.text
    assert approved.json()["status"] == "reviewed"
    own = api.client.get(f"/api/v1/time-week?week={week}", headers=api.headers("rp-studies")).json()
    assert own["review_status"] == "reviewed"
    assert own["review_comment"] == "Contrôle hebdomadaire"
    assert own["revision"] == approved.json()["revision"]
    assert (
        api.client.post(confirm, headers=api.headers("rp-studies"), json=decision).status_code
        == 403
    )
    assert (
        api.client.post(
            f"/api/v1/planning/weekly-reviews/{outsider['id']}/{week}",
            headers=headers,
            json=decision,
        ).status_code
        == 403
    )
    changed = api.client.put(
        f"/api/v1/time-entries/{entry.json()['id']}",
        headers=api.headers("rp-studies"),
        json={"entry_date": str(week), "hours": "3", "study_id": study["id"]},
    )
    assert changed.status_code == 200
    assert (
        api.client.get(f"/api/v1/time-week?week={week}", headers=api.headers("rp-studies")).json()[
            "review_status"
        ]
        == "changed"
    )
    assert api.client.get(url, headers=headers).json()[0]["status"] == "changed"
    assert api.client.post(confirm, headers=headers, json=decision).status_code == 409
    current_week = today - timedelta(days=today.weekday())
    row = api.client.get(
        f"/api/v1/planning/weekly-reviews?week={current_week}", headers=headers
    ).json()[0]
    assert not row["can_review"]
    assert (
        api.client.post(
            f"/api/v1/planning/weekly-reviews/{ctx['responsible']['id']}/{current_week}",
            headers=headers,
            json={"revision": row["revision"]},
        ).status_code
        == 422
    )
