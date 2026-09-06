from typing import Any

import pytest

from tests.integration.conftest import ApiFixture

pytestmark = pytest.mark.integration


def create_study_context(api: ApiFixture) -> dict[str, Any]:
    site = api.create("sites", {"code": "SITE_ETUDES", "label": "Site études"})
    section = api.create(
        "sections", {"code": "SEC_ETUDES", "label": "Section études", "site_id": site["id"]}
    )
    skill = api.create("skills", {"code": "MECANIQUE", "label": "Mécanique"})
    responsible = api.create(
        "users",
        {
            "subject": "rp-studies",
            "display_name": "RP études",
            "email": "rp.studies@example.test",
            "role_code": "RESPONSABLE_PROJET",
            "is_active": True,
            "site_id": site["id"],
            "section_id": section["id"],
            "skill_ids": [skill["id"]],
        },
    )
    park = api.create(
        "vehicle-parks",
        {"code": "PARC_ETUDES", "label": "Parc études", "priority": "P0"},
    )
    priorities = api.client.get("/api/v1/study-priorities", headers=api.headers()).json()
    statuses = api.client.get("/api/v1/study-statuses", headers=api.headers()).json()
    return {
        "site": site,
        "section": section,
        "skill": skill,
        "responsible": responsible,
        "park": park,
        "priority": priorities[0],
        "status": statuses[0],
    }


def payload(context: dict[str, Any], **overrides: Any) -> dict[str, Any]:
    result = {
        "reference": "ETU-0001",
        "title": "Étude de validation",
        "description": "Besoin client détaillé",
        "vehicle_park_id": context["park"]["id"],
        "client": "Client",
        "beneficiary": "Bénéficiaire",
        "technical_contact": "Contact",
        "prescriber": "Prescripteur",
        "is_rac": False,
        "is_innovation": True,
        "budget_code": "BUDGET-01",
        "priority_id": context["priority"]["id"],
        "planned_hours": None,
        "start_date": "2026-09-05",
        "requested_end_date": "2026-10-05",
        "planned_end_date": None,
        "status_id": context["status"]["id"],
        "site_id": context["site"]["id"],
        "section_id": context["section"]["id"],
        "responsible_id": context["responsible"]["id"],
        "required_skill_ids": [context["skill"]["id"]],
    }
    result.update(overrides)
    return result


def test_create_consult_modify_assign_and_audit(api: ApiFixture) -> None:
    context = create_study_context(api)
    created = api.client.post("/api/v1/studies", headers=api.headers(), json=payload(context))
    assert created.status_code == 201, created.text
    study = created.json()
    assert study["remaining_hours"] is None and study["consumed_hours"] == "0"
    assert (
        api.client.get(
            f"/api/v1/studies/{study['id']}", headers=api.headers("rp-studies")
        ).status_code
        == 200
    )
    updated_payload = payload(
        context, planned_hours="48.50", planned_end_date="2026-10-10", title="Étude modifiée"
    )
    updated = api.client.put(
        f"/api/v1/studies/{study['id']}", headers=api.headers(), json=updated_payload
    )
    assert updated.status_code == 200
    assert updated.json()["remaining_hours"] == "48.50"
    audit = api.client.get(
        f"/api/v1/audit-logs?resource=studies&resource_id={study['id']}", headers=api.headers()
    ).json()
    assert {entry["action"] for entry in audit["items"]} == {"created", "updated"}


def test_study_permissions_and_validation(api: ApiFixture) -> None:
    context = create_study_context(api)
    study = api.client.post("/api/v1/studies", headers=api.headers(), json=payload(context)).json()
    assert api.client.get("/api/v1/studies", headers=api.headers("rp-studies")).json()["total"] == 1
    assert (
        api.client.post(
            "/api/v1/studies",
            headers=api.headers("rp-studies"),
            json=payload(context, reference="ETU-0002"),
        ).status_code
        == 403
    )
    assert (
        api.client.get(f"/api/v1/studies/{study['id']}", headers=api.headers("unknown")).status_code
        == 403
    )
    assert (
        api.client.post(
            "/api/v1/studies",
            headers=api.headers(),
            json=payload(context, reference="ETU-0003", requested_end_date="2026-09-01"),
        ).status_code
        == 422
    )
    assert (
        api.client.post(
            "/api/v1/studies",
            headers=api.headers(),
            json=payload(
                context,
                reference="ETU-0004",
                vehicle_park_id="00000000-0000-4000-8000-000000000001",
            ),
        ).status_code
        == 422
    )


def test_business_nature_is_classified_and_preserved_by_legacy_updates(api: ApiFixture) -> None:
    context = create_study_context(api)
    study = api.client.post("/api/v1/studies", headers=api.headers(), json=payload(context)).json()
    route = f"/api/v1/studies/{study['id']}/nature"
    assert study["nature"] is None
    assert (
        api.client.patch(
            route, headers=api.headers("rp-studies"), json={"nature": "ETO"}
        ).status_code
        == 403
    )
    assert (
        api.client.patch(route, headers=api.headers(), json={"nature": "Inconnue"}).status_code
        == 422
    )
    classified = api.client.patch(route, headers=api.headers(), json={"nature": "ETO"})
    assert classified.status_code == 200, classified.text
    assert classified.json()["nature"] == "ETO"
    updated = api.client.put(
        f"/api/v1/studies/{study['id']}", headers=api.headers(), json=payload(context)
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["nature"] == "ETO"
