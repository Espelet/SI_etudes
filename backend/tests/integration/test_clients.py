from datetime import date, timedelta
from typing import Any

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context

pytestmark = pytest.mark.integration


def test_client_portfolio_isolation_routing_and_publication(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    org = api.create("client-organizations", {"code": "CLIENT_A", "label": "Organisme A"})
    other = api.create("client-organizations", {"code": "CLIENT_B", "label": "Organisme B"})
    users = {}
    for sub, role, org_id in [
        ("client-a", "CLIENT", org["id"]),
        ("colleague", "CLIENT", org["id"]),
        ("client-b", "CLIENT", other["id"]),
        ("central", "PILOTE_CENTRAL", None),
        ("local", "PILOTE_LOCAL", None),
        ("section", "CHEF_SECTION", None),
    ]:
        users[sub] = api.create(
            "users",
            {
                "subject": sub,
                "display_name": sub,
                "email": f"{sub}@example.test",
                "role_code": role,
                "organization_id": org_id,
                "site_id": None if org_id else ctx["site"]["id"],
                "section_id": None if org_id else ctx["section"]["id"],
            },
        )
    future = (date.today() + timedelta(days=90)).isoformat()
    data = {
        "nature": "ETO",
        "title": "Réparation automobile",
        "description": "Besoin de réparation du moteur",
        "vehicle_park_id": ctx["park"]["id"],
        "priority_id": ctx["priority"]["id"],
        "budget_code": "CLIENT-TEST",
        "beneficiary": "Atelier",
        "technical_contact": "Contact fictif",
        "requested_end_date": future,
    }

    def get(path: str, who: str = "client-a") -> Any:
        r = api.client.get("/api/v1/" + path, headers=api.headers(who))
        assert r.status_code == 200, r.text
        return r.json()

    def put(path: str, body: dict[str, Any], who: str) -> Any:
        r = api.client.put("/api/v1/" + path, headers=api.headers(who), json=body)
        assert r.status_code == 200, r.text
        return r.json()

    r = api.client.post("/api/v1/client/studies", headers=api.headers("client-a"), json=data)
    assert r.status_code == 201, r.text
    study = r.json()
    sid = study["id"]
    assert study["priority_id"] == data["priority_id"]
    assert study["budget_code"] == "CLIENT-TEST"
    for field in ("priority_id", "vehicle_park_id", "budget_code", "nature"):
        incomplete = {key: value for key, value in data.items() if key != field}
        assert (
            api.client.post(
                "/api/v1/client/studies", headers=api.headers("client-a"), json=incomplete
            ).status_code
            == 422
        )
    assert study["status_code"] == "OUVERTE" and study["communicated_end_date"] is None
    assert (
        "site_id" not in study and "planned_hours" not in study and "workflow_history" not in study
    )
    assert get("client/studies", "colleague")["total"] == 1
    assert get("client/studies", "client-b")["total"] == 0
    assert (
        api.client.get(f"/api/v1/client/studies/{sid}", headers=api.headers("client-b")).status_code
        == 404
    )
    for path in [
        "studies",
        f"studies/{sid}",
        "client-intake",
        "client-organizations",
        "planning/load-plan",
        "users",
    ]:
        assert api.client.get("/api/v1/" + path, headers=api.headers("client-a")).status_code == 403
    assert (
        api.client.post(
            "/api/v1/client/studies",
            headers=api.headers("client-a"),
            json={**data, "site_id": ctx["site"]["id"]},
        ).status_code
        == 422
    )
    assert get("client-intake", "central")[0]["id"] == sid
    assert (
        api.client.put(
            f"/api/v1/studies/{sid}/lifecycle",
            headers=api.headers("central"),
            json={"action": "validate"},
        ).status_code
        == 422
    )
    export = api.client.get("/api/v1/exports/archive", headers=api.headers("central"))
    assert export.status_code == 200, export.text
    from io import BytesIO
    from zipfile import ZipFile

    with ZipFile(BytesIO(export.content)) as archive:
        assert "sources/client_organizations.csv" in archive.namelist()
        assert "sources/client_communications.csv" in archive.namelist()
        assert study["reference"].encode() in archive.read("sources/studies.csv")
    assert (
        api.client.get("/api/v1/exports/archive", headers=api.headers("client-a")).status_code
        == 403
    )
    priorities = get("study-priorities", "central-test")
    qualification = {
        "site_id": ctx["site"]["id"],
        "priority_id": priorities[0]["id"],
        "nature": "ETO",
        "budget_code": "TEST",
        "prescriber": "Prescripteur",
        "start_date": date.today().isoformat(),
    }
    assert (
        api.client.put(
            f"/api/v1/client-intake/{sid}", headers=api.headers("local"), json=qualification
        ).status_code
        == 403
    )
    put(f"client-intake/{sid}", qualification, "central")
    assert get("client-intake", "central") == []
    assert get(f"client/studies/{sid}")["status_code"] == "OUVERTE"
    put(f"studies/{sid}/lifecycle", {"action": "validate"}, "central")
    put(
        f"studies/{sid}/assignment",
        {"section_id": ctx["section"]["id"], "responsible_id": ctx["responsible"]["id"]},
        "local",
    )
    put(
        f"studies/{sid}/planning",
        {
            "planned_hours": "100",
            "planned_end_date": future,
            "comment": "INTERNAL SECRET",
            "client_comment": "Votre échéance est confirmée.",
        },
        "rp-studies",
    )

    def approve(who: str) -> None:
        state = get(f"studies/{sid}/workflow", "central")
        put(
            f"studies/{sid}/workflow",
            {"action": "approve", "request_id": state["pending"]["id"]},
            who,
        )

    approve("section")
    assert get(f"client/studies/{sid}")["communicated_end_date"] is None
    approve("local")
    published = get(f"client/studies/{sid}")
    assert published["communicated_end_date"] == future
    assert published["messages"][0]["comment"] == "Votre échéance est confirmée."
    assert "INTERNAL SECRET" not in str(published)
    assert get("client/studies?statuses=EN_COURS&statuses=TERMINEE")["total"] == 1
    assert get("client/studies?statuses=OUVERTE")["total"] == 0
    new_end = (date.today() + timedelta(days=120)).isoformat()
    proposed = {
        "planned_hours": "120",
        "planned_end_date": new_end,
        "comment": "INTERNAL REPLAN",
        "client_comment": "Nouvelle échéance.",
    }
    put(f"studies/{sid}/planning", proposed, "rp-studies")
    approve("section")
    pending = get(f"studies/{sid}/workflow", "central")["pending"]["id"]
    put(
        f"studies/{sid}/workflow",
        {"action": "reject", "request_id": pending, "comment": "À corriger"},
        "local",
    )
    assert get(f"client/studies/{sid}")["communicated_end_date"] == future
    assert len(get(f"client/studies/{sid}")["messages"]) == 1
    put(f"studies/{sid}/planning", proposed, "rp-studies")
    approve("section")
    approve("local")
    assert get(f"client/studies/{sid}")["communicated_end_date"] == new_end
    assert len(get(f"client/studies/{sid}")["messages"]) == 2
    target = api.create("sites", {"code": "DEST_CLIENT", "label": "Destination"})
    put(f"studies/{sid}/workflow", {"action": "transfer", "site_id": target["id"]}, "central")
    assert get(f"client/studies/{sid}")["status_code"] == "A_PLANIFIER"
    assert get("client/studies", "colleague")["total"] == 1
    assert get("client/studies", "client-b")["total"] == 0
    u = users["client-a"]
    put(
        f"users/{u['id']}",
        {k: v for k, v in {**u, "is_active": False}.items() if k not in ("id", "issuer")},
        "central-test",
    )
    assert (
        api.client.get("/api/v1/client/studies", headers=api.headers("client-a")).status_code == 403
    )
    put(
        f"client-organizations/{org['id']}",
        {"code": org["code"], "label": org["label"], "is_active": False},
        "central-test",
    )
    assert (
        api.client.get("/api/v1/client/studies", headers=api.headers("colleague")).status_code
        == 403
    )


def test_historical_link_is_explicit_and_client_cannot_use_old_rp_assignment(
    api: ApiFixture,
) -> None:
    from tests.integration.test_studies import payload

    ctx = create_study_context(api)
    study = api.create("studies", payload(ctx))
    org = api.create("client-organizations", {"code": "HIST_CLIENT", "label": "Client"})
    rp = ctx["responsible"]
    changed = {k: v for k, v in rp.items() if k not in ("id", "issuer")}
    changed.update(
        role_code="CLIENT", organization_id=org["id"], site_id=None, section_id=None, skill_ids=[]
    )
    result = api.client.put(f"/api/v1/users/{rp['id']}", headers=api.headers(), json=changed)
    assert result.status_code == 200, result.text
    headers = api.headers("rp-studies")
    path = f"/api/v1/client/studies/{study['id']}"
    assert api.client.get(path, headers=headers).status_code == 404
    assert api.client.get(f"/api/v1/studies/{study['id']}", headers=headers).status_code == 403
    assert (
        api.client.get(f"/api/v1/studies/{study['id']}/workflow", headers=headers).status_code
        == 403
    )
    link = f"/api/v1/client-links/{study['id']}"
    assert (
        api.client.put(link, headers=headers, json={"organization_id": org["id"]}).status_code
        == 403
    )
    result = api.client.put(link, headers=api.headers(), json={"organization_id": org["id"]})
    assert result.status_code == 200, result.text
    external = api.client.get(path, headers=headers).json()
    assert external["communicated_end_date"] is None and external["messages"] == []
    assert "planned_hours" not in external
    assert (
        api.client.put(link, headers=api.headers(), json={"organization_id": org["id"]}).status_code
        == 409
    )


def test_working_dataset_clients_and_admin_test_mode(api: ApiFixture) -> None:
    from uuid import UUID

    from app.seed_clients import attach_working_studies, provision_clients
    from tests.integration.test_studies import payload

    ctx = create_study_context(api)
    for index in range(4):
        api.create("studies", {**payload(ctx), "reference": f"CLIENT-FIX-{index}"})
    from fastapi import FastAPI

    assert isinstance(api.client.app, FastAPI)
    with api.client.app.state.sessions() as session:
        provision_clients(session, UUID(api.admin_id), "https://identity.test")
        result = attach_working_studies(session, UUID(api.admin_id))
        assert result["linked"] == 5
        assert attach_working_studies(session, UUID(api.admin_id)) == {"linked": 0, "published": 0}
    headers = {**api.headers(), "X-Test-Role": "CLIENT"}
    options = api.client.get("/api/v1/client/options", headers=headers)
    assert options.status_code == 200, options.text
    assert options.json()["parks"] and options.json()["priorities"]
    portfolio = api.client.get("/api/v1/client/studies", headers=headers)
    assert portfolio.status_code == 200, portfolio.text
    a = api.client.get("/api/v1/client/studies", headers=api.headers("client-demo-a")).json()
    b = api.client.get("/api/v1/client/studies", headers=api.headers("client-demo-b")).json()
    others = [
        api.client.get(
            "/api/v1/client/studies", headers=api.headers(f"client-demo-{suffix}")
        ).json()
        for suffix in ("c", "d", "e")
    ]
    assert sum(p["total"] for p in [a, b, *others]) == 5
    assert all(p["total"] == 1 for p in [a, b, *others])
    assert portfolio.json()["total"] == a["total"]
    assert not ({s["id"] for s in a["items"]} & {s["id"] for s in b["items"]})


def test_central_validates_client_study_with_site_and_nature(api: ApiFixture) -> None:
    from uuid import uuid4

    from tests.integration.test_studies import payload

    ctx = create_study_context(api)
    study = api.create("studies", payload(ctx))
    # Use a genuine unsited Client intake, retaining priority and budget.
    org = api.create("client-organizations", {"code": "DIRECT", "label": "Organisme direct"})
    api.create(
        "users",
        {
            "subject": "client-direct",
            "display_name": "Client direct",
            "email": "direct@example.test",
            "role_code": "CLIENT",
            "organization_id": org["id"],
        },
    )
    data = {
        "nature": "ETO",
        "title": "Validation directe",
        "description": "Besoin",
        "vehicle_park_id": ctx["park"]["id"],
        "priority_id": ctx["priority"]["id"],
        "budget_code": "DIRECT",
        "beneficiary": "Atelier",
        "technical_contact": "Contact",
        "requested_end_date": (date.today() + timedelta(days=90)).isoformat(),
    }
    r = api.client.post("/api/v1/client/studies", headers=api.headers("client-direct"), json=data)
    assert r.status_code == 201, r.text
    sid = r.json()["id"]
    path = f"/api/v1/studies/{sid}/lifecycle"
    valid = {"action": "validate", "site_id": ctx["site"]["id"], "nature": "ETO"}
    assert api.client.put(path, headers=api.headers("client-direct"), json=valid).status_code == 403
    assert (
        api.client.put(
            path, headers=api.headers(), json={**valid, "site_id": str(uuid4())}
        ).status_code
        == 422
    )
    assert (
        api.client.put(
            path, headers=api.headers(), json={**valid, "nature": "Inconnue"}
        ).status_code
        == 422
    )
    before = api.client.get(f"/api/v1/studies/{sid}", headers=api.headers()).json()
    assert before["site_id"] is None and before["validated_at"] is None
    result = api.client.put(
        path, headers=api.headers(), json={"action": "validate", "site_id": ctx["site"]["id"]}
    )
    assert result.status_code == 200, result.text
    assert result.json()["status_code"] == "A_PLANIFIER"
    assert result.json()["nature"] == "ETO" and result.json()["site_id"] == ctx["site"]["id"]
    assert result.json()["budget_code"] == "DIRECT"
    assert api.client.put(path, headers=api.headers(), json=valid).status_code == 422
    # The same action is available for studies already opened by pilots.
    result = api.client.put(
        f"/api/v1/studies/{study['id']}/lifecycle", headers=api.headers(), json=valid
    )
    assert result.status_code == 200, result.text
