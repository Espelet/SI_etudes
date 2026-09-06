from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal
from typing import Any

import pytest

from app.modules.planning.reporting import next_workday, workdays
from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_monthly_capacity_specialities_and_daily_limit(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    user = ctx["responsible"]["id"]
    url = f"/api/v1/planning/team/{user}"
    headers = api.headers()
    team = api.client.get("/api/v1/planning/team", headers=headers).json()
    assert next(p for p in team if p["id"] == user)["daily_hours"] == "7.60"
    second = api.create("skills", {"code": "ELEC", "label": "Électronique"})
    settings: dict[str, Any] = {
        "daily_hours": "7.6",
        "specialities": [
            {"skill_id": ctx["skill"]["id"], "percentage": "80"},
            {"skill_id": second["id"], "percentage": "20"},
        ],
    }
    saved = api.client.put(url, headers=headers, json=settings)
    assert saved.status_code == 200, saved.text
    invalid = {
        **settings,
        "specialities": [{**s, "percentage": "60"} for s in settings["specialities"]],
    }
    assert api.client.put(url, headers=headers, json=invalid).status_code == 422
    assert (
        api.client.put(
            url, headers=headers, json={**settings, "specialities": settings["specialities"] * 2}
        ).status_code
        == 422
    )
    assert api.client.put(url, headers=api.headers("rp-studies"), json=settings).status_code == 403
    day = date.today()
    month_url = f"{url}/months/{day.replace(day=1)}"
    assert api.client.put(month_url, headers=headers, json={"percentage": "101"}).status_code == 422
    assert api.client.put(month_url, headers=headers, json={"percentage": "50"}).status_code == 200
    end = next_workday(day + timedelta(days=10))
    study = api.create(
        "studies",
        payload(ctx, start_date=str(day), requested_end_date=str(end), planned_hours="100"),
    )
    query = f"/api/v1/planning/load-plan?skill={ctx['skill']['id']}&responsible={user}"
    plan = api.client.get(query, headers=headers)
    assert plan.status_code == 200, plan.text
    result = plan.json()
    assert result["start_date"] == str(day)
    assert result["end_date"] == str(end.replace(day=monthrange(end.year, end.month)[1]))
    assert sum(Decimal(d["load"]) for d in result["timeline"]) == 100
    for d in result["timeline"]:
        month = date.fromisoformat(d["month"])
        first = max(day, month)
        last = month.replace(day=monthrange(month.year, month.month)[1])
        from app.modules.planning.reporting import workdays

        expected = (
            Decimal(len(workdays(first, last)))
            * Decimal("7.6")
            * Decimal(".8")
            * (Decimal(".5") if month.month == day.month else 1)
        )
        assert Decimal(d["capacity"]) == expected
    rp = api.headers("rp-studies")
    entry = {"entry_date": str(day), "study_id": study["id"], "hours": "7.6"}
    assert api.client.post("/api/v1/time-entries", headers=rp, json=entry).status_code == 201
    assert (
        api.client.post(
            "/api/v1/time-entries", headers=rp, json={**entry, "hours": "0.01"}
        ).status_code
        == 422
    )
    # Monthly availability affects the forecast, never the daily time-entry limit.
    assert api.client.put(month_url, headers=headers, json={"percentage": "0"}).status_code == 200
    zero_month = api.client.get(query, headers=headers).json()["timeline"]
    assert all(
        Decimal(d["capacity"]) == 0
        for d in zero_month
        if date.fromisoformat(d["month"]).month == day.month
    )


def test_live_overview_filters_scope_and_no_saved_period(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    day = date.today()
    api.create(
        "studies",
        payload(
            ctx,
            start_date=str(day),
            requested_end_date=str(day + timedelta(days=10)),
            planned_hours="20",
        ),
    )
    api.create(
        "users",
        {
            "subject": "local-window",
            "display_name": "Pilote",
            "email": "pilot@example.test",
            "role_code": "PILOTE_LOCAL",
            "site_id": ctx["site"]["id"],
        },
    )
    local = api.headers("local-window")
    url = f"/api/v1/planning/overview?start_date={day}&end_date={day + timedelta(days=30)}"
    assert len(api.client.get(url, headers=local).json()["studies"]) == 1
    assert api.client.get("/api/v1/planning/periods", headers=local).json() == []
    assert api.client.get(url + "&client=absent", headers=local).json()["studies"] == []
    assert api.client.get(url + "&is_innovation=false", headers=local).json()["studies"] == []
    assert (
        len(
            api.client.get(
                url
                + f"&responsible={ctx['responsible']['id']}&section={ctx['section']['id']}"
                + "&sort=planned_hours&descending=true",
                headers=local,
            ).json()["studies"]
        )
        == 1
    )
    outsider = api.create("sites", {"code": "OUTSIDE", "label": "Autre BE"})
    other = api.create(
        "users",
        {
            "subject": "outside-window",
            "display_name": "Autre",
            "email": "other@example.test",
            "role_code": "RESPONSABLE_PROJET",
            "site_id": outsider["id"],
        },
    )
    assert other["id"] not in {
        p["id"] for p in api.client.get("/api/v1/planning/team", headers=local).json()
    }
    assert (
        api.client.put(
            f"/api/v1/planning/team/{other['id']}",
            headers=local,
            json={"daily_hours": "5", "specialities": []},
        ).status_code
        == 403
    )
    assert (
        api.client.put(
            f"/api/v1/planning/team/{other['id']}/months/{day.replace(day=1)}",
            headers=local,
            json={"percentage": "50"},
        ).status_code
        == 403
    )
    assert api.client.get(url, headers=api.headers("rp-studies")).status_code == 403


def test_cross_month_capacity_and_weekdays(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    user = ctx["responsible"]["id"]
    headers = api.headers()
    assert (
        api.client.put(
            f"/api/v1/planning/team/{user}/months/2027-02-01",
            headers=headers,
            json={"percentage": "0"},
        ).status_code
        == 200
    )
    assert (
        api.client.put(
            f"/api/v1/planning/team/{user}/months/2027-03-01",
            headers=headers,
            json={"percentage": "50"},
        ).status_code
        == 200
    )
    url = f"/api/v1/planning/overview?start_date=2027-02-01&end_date=2027-03-31&responsible={user}"
    result = api.client.get(url, headers=headers)
    assert result.status_code == 200, result.text
    expected = Decimal("7.6") * Decimal(".5") * len(workdays(date(2027, 3, 1), date(2027, 3, 31)))
    assert Decimal(result.json()["people"][0]["capacity"]) == expected
