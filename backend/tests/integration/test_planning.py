from datetime import date, timedelta
from uuid import uuid4

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_load_capacity_filters_and_scope(api: ApiFixture) -> None:
    context = create_study_context(api)
    today = date.today()
    end = today + timedelta(days=9)
    api.create(
        "studies",
        payload(context, planned_hours="100", start_date=str(today), requested_end_date=str(end)),
    )
    api.create(
        "studies",
        payload(context, reference="UNKNOWN", start_date=str(today), requested_end_date=str(end)),
    )
    period_payload = {"label": "Recette", "start_date": str(today), "end_date": str(end)}
    period = api.create("planning/periods", period_payload)
    url = f"/api/v1/planning/periods/{period['id']}"
    cap_url = f"{url}/capacities/{context['responsible']['id']}"
    headers = api.headers()
    assert (
        api.client.post(
            "/api/v1/planning/periods", headers=headers, json=period_payload
        ).status_code
        == 409
    )
    assert api.client.put(cap_url, headers=headers, json={"hours": "-1"}).status_code == 422
    data = api.client.get(f"{url}/load", headers=headers).json()
    assert data["people"][0]["capacity"] is None
    assert data["people"][0]["unknown_estimates"] == 1
    assert api.client.put(cap_url, headers=headers, json={"hours": "80"}).status_code == 200
    data = api.client.get(f"{url}/load", headers=headers).json()
    assert data["people"][0]["load"] == "100.00"
    assert data["people"][0]["available"] == "-20.00"
    assert data["people"][0]["rate"] == "125.00"
    assert data["parks"][0]["load"] == "100.00"
    assert (
        len(
            api.client.get(f"{url}/load?skill={context['skill']['id']}", headers=headers).json()[
                "studies"
            ]
        )
        == 2
    )
    assert api.client.get(f"{url}/load?park={uuid4()}", headers=headers).json()["studies"] == []
    assert api.client.get(f"{url}/load?kind=standard", headers=headers).json()["studies"] == []
    assert api.client.get(f"{url}/load", headers=api.headers("rp-studies")).status_code == 403
    assert (
        api.client.put(cap_url, headers=api.headers("rp-studies"), json={"hours": "0"}).status_code
        == 403
    )
    for role in ("PILOTE_LOCAL",):
        api.create(
            "users",
            {
                "subject": role,
                "display_name": role,
                "email": f"{role}@example.test",
                "role_code": role,
                "site_id": context["site"]["id"],
                "section_id": context["section"]["id"],
            },
        )
        assert len(api.client.get(f"{url}/load", headers=api.headers(role)).json()["studies"]) == 2
        assert (
            api.client.put(cap_url, headers=api.headers(role), json={"hours": "0"}).status_code
            == 200
        )
    assert (
        api.client.get(f"{url}/load?section={uuid4()}", headers=api.headers("PILOTE_LOCAL")).json()[
            "studies"
        ]
        == []
    )
    other_site = api.create("sites", {"code": "OTHER", "label": "Autre site"})
    api.create(
        "users",
        {
            "subject": "outside",
            "display_name": "Extérieur",
            "email": "outside@example.test",
            "role_code": "PILOTE_LOCAL",
            "site_id": other_site["id"],
        },
    )
    assert api.client.get(f"{url}/load", headers=api.headers("outside")).json()["studies"] == []
    assert (
        api.client.put(cap_url, headers=api.headers("outside"), json={"hours": "10"}).status_code
        == 403
    )
    assert (
        api.client.get(
            f"{url}/load", headers={**headers, "X-Test-Role": "PILOTE_LOCAL"}
        ).status_code
        == 403
    )


def test_period_allocation_and_indicators(api: ApiFixture) -> None:
    context = create_study_context(api)
    today = date.today()
    statuses = {
        s["code"]: s["id"]
        for s in api.client.get("/api/v1/study-statuses", headers=api.headers()).json()
    }
    for code, days, status in (
        ("FUTURE", 9, "EN_COURS"),
        ("LATE", -1, "BLOQUEE"),
        ("DONE", 0, "TERMINEE"),
    ):
        api.create(
            "studies",
            payload(
                context,
                reference=code,
                planned_hours="100",
                start_date=str(today - timedelta(days=5)),
                requested_end_date=str(today + timedelta(days=days)),
                status_id=statuses[status],
            ),
        )
    period = api.create(
        "planning/periods",
        {"label": "5 jours", "start_date": str(today), "end_date": str(today + timedelta(days=4))},
    )
    data = api.client.get(
        f"/api/v1/planning/periods/{period['id']}/load", headers=api.headers()
    ).json()
    loads = {s["reference"]: s["period_load"] for s in data["studies"]}
    assert loads == {"FUTURE": "50.00", "LATE": "100.00", "DONE": "0"}
    assert data["indicators"]["bloquees"] == 1
    assert data["indicators"]["terminees"] == 1
    assert data["indicators"]["a_replanifier"] == 1
    assert data["parks"][0]["progress"] == "33.33"
