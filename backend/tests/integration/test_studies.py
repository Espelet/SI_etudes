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
        "nature": "ETO",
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
    updated_payload = payload(context, reference=study["reference"], title="Étude modifiée")
    updated = api.client.put(
        f"/api/v1/studies/{study['id']}", headers=api.headers(), json=updated_payload
    )
    assert updated.status_code == 200
    assert updated.json()["remaining_hours"] is None
    assert updated.json()["title"] == "Étude modifiée"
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
    assert study["nature"] == "ETO"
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
        f"/api/v1/studies/{study['id']}",
        headers=api.headers(),
        json=payload(context, reference=study["reference"]),
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["nature"] == "ETO"


def test_creation_requires_nature_and_rejects_retired_flags(api: ApiFixture) -> None:
    context = create_study_context(api)
    data = payload(context)
    for invalid in (
        {key: value for key, value in data.items() if key != "nature"},
        {**data, "nature": None},
        {**data, "nature": "Inconnue"},
        {**data, "is_rac": True},
        {**data, "is_innovation": False},
    ):
        response = api.client.post("/api/v1/studies", headers=api.headers(), json=invalid)
        assert response.status_code == 422, response.text
    created = api.create("studies", data)
    assert created["nature"] == "ETO"
    assert "is_rac" not in created and "is_innovation" not in created


def test_retired_classification_is_archived_and_reversible(api: ApiFixture) -> None:
    from runpy import run_path
    from uuid import UUID

    from alembic.migration import MigrationContext
    from alembic.operations import Operations
    from fastapi import FastAPI
    from sqlalchemy import inspect, text

    study = api.create("studies", payload(create_study_context(api)))
    assert isinstance(api.client.app, FastAPI)
    migration = run_path("alembic/versions/0029_study_nature_only.py")
    with api.client.app.state.sessions() as session:
        connection = session.connection()
        # Restore the two legacy columns inside the test transaction only.
        connection.execute(
            text("ALTER TABLE studies ADD COLUMN is_rac boolean NOT NULL DEFAULT false")
        )
        connection.execute(
            text("ALTER TABLE studies ADD COLUMN is_innovation boolean NOT NULL DEFAULT false")
        )
        connection.execute(text("UPDATE studies SET is_rac=true, is_innovation=true"))
        with Operations.context(MigrationContext.configure(connection)):
            migration["upgrade"]()
        assert not {"is_rac", "is_innovation"} & {
            column["name"] for column in inspect(connection).get_columns("studies")
        }
        assert (
            connection.scalar(
                text("SELECT nature FROM studies WHERE id=:id"), {"id": UUID(study["id"])}
            )
            == "ETO"
        )
        assert connection.scalar(
            text(
                "SELECT before FROM audit_logs WHERE action='study_classification_retired' "
                "AND resource_id=:id"
            ),
            {"id": UUID(study["id"])},
        ) == {"is_rac": True, "is_innovation": True}
        with Operations.context(MigrationContext.configure(connection)):
            migration["downgrade"]()
        assert connection.execute(
            text("SELECT is_rac, is_innovation FROM studies WHERE id=:id"),
            {"id": UUID(study["id"])},
        ).one() == (True, True)
