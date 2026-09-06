from datetime import date, timedelta
from typing import Any

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def candidate(
    api: ApiFixture, context: dict[str, Any], subject: str, *, skills: bool = True
) -> dict[str, Any]:
    return api.create(
        "users",
        {
            "subject": subject,
            "display_name": subject,
            "email": f"{subject}@example.test",
            "role_code": "RESPONSABLE_PROJET",
            "site_id": context["site"]["id"],
            "section_id": context["section"]["id"],
            "skill_ids": [context["skill"]["id"]] if skills else [],
        },
    )


def test_recommend_confirm_audit_and_stale_capacity(api: ApiFixture) -> None:
    context = create_study_context(api)
    next_section = api.create(
        "sections", {"code": "SECTION_B", "label": "Section B", "site_id": context["site"]["id"]}
    )
    other_context = {**context, "section": next_section}
    person = candidate(api, other_context, "candidate")
    unskilled = candidate(api, context, "unskilled", skills=False)
    headers = api.headers()
    assert (
        api.client.put(
            f"/api/v1/planning/team/{person['id']}",
            headers=headers,
            json={
                "daily_hours": "7.6",
                "specialities": [{"skill_id": context["skill"]["id"], "percentage": "100"}],
            },
        ).status_code
        == 200
    )
    day = date.today()
    while day.weekday() >= 5:
        day += timedelta(days=1)
    target = api.create(
        "studies",
        payload(
            context,
            start_date=str(day),
            requested_end_date=str(day + timedelta(days=30)),
            planned_hours="20",
        ),
    )
    url = f"/api/v1/planning/assignment/{target['id']}"
    response = api.client.get(url, headers=headers)
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["candidates"][0]["user_id"] == person["id"]
    assert not next(c for c in result["candidates"] if c["user_id"] == unskilled["id"])["eligible"]
    assert (
        api.client.get(f"/api/v1/studies/{target['id']}", headers=headers).json()["responsible_id"]
        == context["responsible"]["id"]
    )
    assert (
        api.client.post(
            url,
            headers=headers,
            json={"user_id": unskilled["id"], "revision": result["revision"], "reason": "Test"},
        ).status_code
        == 422
    )
    # Capacity changes after the preview must invalidate the human confirmation.
    assert (
        api.client.put(
            f"/api/v1/planning/team/{person['id']}/months/{day.replace(day=1)}",
            headers=headers,
            json={"percentage": "50"},
        ).status_code
        == 200
    )
    decision = {
        "user_id": person["id"],
        "revision": result["revision"],
        "reason": "Capacité disponible dans la section B",
    }
    assert api.client.post(url, headers=headers, json=decision).status_code == 409
    decision["revision"] = api.client.get(url, headers=headers).json()["revision"]
    saved = api.client.post(url, headers=headers, json=decision)
    assert saved.status_code == 200, saved.text
    assert saved.json()["responsible_id"] == person["id"]
    assert saved.json()["section_id"] == next_section["id"]
    assert saved.json()["planned_hours"] == "20.00"
    assert api.client.post(url, headers=headers, json=decision).status_code == 409
    audit = api.client.get(
        f"/api/v1/audit-logs?resource=studies&resource_id={target['id']}", headers=headers
    ).json()
    event = next(e for e in audit["items"] if e["action"] == "assigned")
    assert event["after"]["decision_reason"] == decision["reason"]


def test_local_scope_and_retired_roles(api: ApiFixture) -> None:
    context = create_study_context(api)
    target = api.create("studies", payload(context))
    outside = api.create("sites", {"code": "OUTSIDE_ASSIGN", "label": "Autre bureau"})
    api.create(
        "users",
        {
            "subject": "local-assign",
            "display_name": "Local",
            "email": "local@example.test",
            "role_code": "PILOTE_LOCAL",
            "site_id": outside["id"],
        },
    )
    headers = api.headers("local-assign")
    url = f"/api/v1/planning/assignment/{target['id']}"
    assert api.client.get(url, headers=headers).status_code == 403
    assert api.client.get("/api/v1/planning/assignment-studies", headers=headers).json() == []
    assert api.client.get("/api/v1/studies", headers=headers).json()["total"] == 0
    assert api.client.get(f"/api/v1/studies/{target['id']}", headers=headers).status_code == 403
    assert (
        api.client.put(
            f"/api/v1/studies/{target['id']}", headers=headers, json=payload(context)
        ).status_code
        == 403
    )
    assert api.client.get(url, headers=api.headers("rp-studies")).status_code == 403
    for role in ("CHEF_BE", "CHEF_SECTION"):
        assert (
            api.client.get(
                "/api/v1/users/me", headers={**api.headers(), "X-Test-Role": role}
            ).status_code
            == 422
        )
        assert (
            api.client.post(
                "/api/v1/users",
                headers=api.headers(),
                json={
                    "subject": role,
                    "display_name": role,
                    "email": "old@example.test",
                    "role_code": role,
                },
            ).status_code
            == 422
        )
    assert {r["code"] for r in api.client.get("/api/v1/roles", headers=api.headers()).json()} == {
        "PILOTE_LOCAL",
        "PILOTE_CENTRAL",
        "RESPONSABLE_PROJET",
        "OPERATEUR_ATELIER",
    }


def test_demo_provides_candidates_without_admin_attributes(api: ApiFixture) -> None:
    assert api.client.post("/api/v1/users/me/test-data", headers=api.headers()).status_code == 200
    headers = {**api.headers(), "X-Test-Role": "PILOTE_LOCAL"}
    studies = api.client.get("/api/v1/planning/assignment-studies", headers=headers).json()
    target = next(s for s in studies if s["reference"].endswith("NORMALE"))
    response = api.client.get(f"/api/v1/planning/assignment/{target['id']}", headers=headers)
    assert response.status_code == 200, response.text
    assert len(response.json()["candidates"]) == 2
    assert all(c["eligible"] for c in response.json()["candidates"])
    me = api.client.get("/api/v1/users/me", headers=api.headers()).json()
    assert me["site_id"] is None and me["section_id"] is None
