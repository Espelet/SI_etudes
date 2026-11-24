from typing import Any, cast

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_full_review_replanning_block_completion_and_transfer(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    for subject, role in [
        ("local", "PILOTE_LOCAL"),
        ("section", "CHEF_SECTION"),
        ("central", "PILOTE_CENTRAL"),
    ]:
        api.create(
            "users",
            {
                "subject": subject,
                "display_name": subject,
                "email": f"{subject}@example.test",
                "role_code": role,
                "site_id": ctx["site"]["id"],
                "section_id": ctx["section"]["id"],
                "skill_ids": [],
            },
        )
    study = api.create("studies", payload(ctx, section_id=None, responsible_id=None))
    path = f"/api/v1/studies/{study['id']}"

    def put(suffix: str, who: str, body: dict[str, Any], expected: int = 200) -> dict[str, Any]:
        r = api.client.put(path + suffix, headers=api.headers(who), json=body)
        assert r.status_code == expected, r.text
        return cast(dict[str, Any], r.json())

    def state(who: str = "central-test") -> dict[str, Any]:
        r = api.client.get(path + "/workflow", headers=api.headers(who))
        assert r.status_code == 200, r.text
        return cast(dict[str, Any], r.json())

    def approve(who: str) -> dict[str, Any]:
        return put("/workflow", who, {"action": "approve", "request_id": state()["pending"]["id"]})

    put("/lifecycle", "central", {"action": "validate"})
    put(
        "/assignment",
        "local",
        {"section_id": ctx["section"]["id"], "responsible_id": ctx["responsible"]["id"]},
    )
    plan = {"planned_hours": "100", "planned_end_date": "2027-12-01"}
    proposed = put("/planning", "rp-studies", plan)
    assert proposed["planned_hours"] is None and proposed["status_code"] == "A_PLANIFIER"
    put("/workflow", "local", {"action": "approve", "request_id": state()["pending"]["id"]}, 403)
    approve("section")
    assert state()["study"]["planned_hours"] is None
    approve("local")
    assert state()["study"]["status_code"] == "EN_COURS"
    put("/planning", "rp-studies", plan, 422)
    put(
        "/planning",
        "rp-studies",
        {**plan, "planned_hours": "120", "comment": "Charge complémentaire"},
    )
    assert state()["study"]["status_code"] == "A_REPLANIFIER"
    approve("section")
    approve("local")
    assert state()["index"] == "B"
    put("/workflow", "rp-studies", {"action": "block", "comment": "Composant indisponible"})
    assert state()["study"]["status_code"] == "EN_COURS"
    approve("section")
    assert state()["study"]["status_code"] == "BLOQUEE"
    put("/lifecycle", "local", {"action": "unblock"})
    put("/workflow", "rp-studies", {"action": "complete"})
    approve("section")
    assert state()["study"]["status_code"] != "TERMINEE"
    # Refusal keeps the current plan and is recorded.
    put(
        "/workflow",
        "local",
        {
            "action": "reject",
            "request_id": state()["pending"]["id"],
            "comment": "Contrôle manquant",
        },
    )
    # Closure has no effect until both reviewers approve.
    put("/workflow", "rp-studies", {"action": "complete"})
    approve("section")
    approve("local")
    assert state()["study"]["status_code"] == "TERMINEE"
    closed = api.client.get("/api/v1/planning/load-plan", headers=api.headers("central")).json()
    assert not any(s["id"] == study["id"] and not s["finished"] for s in closed["studies"])
    # Transfer another active study, preserving its approved plan in history.
    study = api.create("studies", payload(ctx, reference="", section_id=None, responsible_id=None))
    path = f"/api/v1/studies/{study['id']}"
    put("/lifecycle", "central", {"action": "validate"})
    put("/assignment", "local", {"section_id": ctx["section"]["id"]})
    assert state()["study"]["responsible_id"] is None
    put(
        "/assignment",
        "local",
        {"section_id": ctx["section"]["id"], "responsible_id": ctx["responsible"]["id"]},
    )
    put("/planning", "rp-studies", plan)
    approve("section")
    approve("local")
    target = api.create("sites", {"code": "OTHER_WORKFLOW", "label": "Autre site"})
    moved = put("/workflow", "central", {"action": "transfer", "site_id": target["id"]})
    assert moved["study"]["status_code"] == "A_PLANIFIER"
    assert moved["history"][-1]["previous_site_label"] == "Site études"
    assert moved["history"][-1]["site_label"] == "Autre site"
    assert moved["study"]["responsible_id"] is None
    assert moved["study"]["planned_hours"] is None
    assert moved["index"] == "A" and len(moved["history"]) == 2
    assert api.client.get(path, headers=api.headers("rp-studies")).status_code == 403

    put("/lifecycle", "central", {"action": "validate"}, 422)
