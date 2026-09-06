import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_document_reservations_versions_and_permissions(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    study = api.create("studies", payload(ctx))
    types = api.client.get("/api/v1/document-types", headers=api.headers()).json()["items"]
    assert len(types) == 6
    url = f"/api/v1/studies/{study['id']}/documents"
    body = {
        "type_id": types[0]["id"],
        "title": "Plan test",
        "description": "Première définition",
        "change_reason": "Réservation initiale",
    }
    headers = api.headers("rp-studies")
    first = api.client.post(url, headers=headers, json=body)
    assert first.status_code == 201, first.text
    doc = first.json()
    second = api.client.post(url, headers=headers, json=body)
    assert second.status_code == 201
    assert doc["number"] != second.json()["number"]
    assert len(api.client.get(url, headers=headers).json()) == 2
    version_url = f"/api/v1/documents/{doc['id']}/versions"
    update = {
        "title": "Plan corrigé",
        "description": "Deuxième définition",
        "change_reason": "Correction de cote",
        "expected_version": 1,
    }
    version = api.client.post(version_url, headers=headers, json=update)
    assert version.status_code == 201, version.text
    assert [v["version"] for v in version.json()["versions"]] == [2, 1]
    assert version.json()["versions"][1]["description"] == "Première définition"
    assert version.json()["number"] == doc["number"]
    assert api.client.post(version_url, headers=headers, json=update).status_code == 409
    api.create(
        "users",
        {
            "subject": "other-doc-rp",
            "display_name": "Autre RP",
            "email": "other@example.test",
            "role_code": "RESPONSABLE_PROJET",
        },
    )
    assert api.client.get(url, headers=api.headers("other-doc-rp")).status_code == 403
    assert (
        api.client.post(version_url, headers=api.headers("other-doc-rp"), json=update).status_code
        == 403
    )
    custom = api.create("document-types", {"code": "NOTE_TEST", "label": "Note de test"})
    assert (
        api.client.post(url, headers=headers, json={**body, "type_id": custom["id"]}).status_code
        == 201
    )
    assert api.client.get(url, headers=api.headers()).status_code == 403
    assert api.client.post(url, headers=api.headers(), json=body).status_code == 403
    assert (
        api.client.get(
            "/api/v1/audit-logs?resource=study-documents", headers=api.headers()
        ).status_code
        == 403
    )
    audit = api.client.get("/api/v1/audit-logs", headers=api.headers()).json()
    assert all(e["resource"] != "study-documents" for e in audit["items"])
    api.create(
        "users",
        {
            "subject": "local-doc",
            "display_name": "Pilote local",
            "email": "local@example.test",
            "role_code": "PILOTE_LOCAL",
            "site_id": ctx["site"]["id"],
        },
    )
    local = api.headers("local-doc")
    assert api.client.get(url, headers=local).status_code == 200
    assert api.client.post(url, headers=local, json=body).status_code == 403
    release_url = f"/api/v1/documents/{doc['id']}/release"
    assert (
        api.client.post(release_url, headers=local, json={"reason": "Inutile"}).status_code == 403
    )
    released = api.client.post(
        release_url, headers=headers, json={"reason": "Document finalement inutile"}
    )
    assert released.status_code == 200, released.text
    assert released.json()["released_at"] is not None
    assert not released.json()["can_release"] and not released.json()["can_version"]
    assert api.client.post(release_url, headers=headers, json={"reason": "Bis"}).status_code == 409
    assert (
        api.client.post(
            version_url, headers=headers, json={**update, "expected_version": 2}
        ).status_code
        == 409
    )
    assert api.client.get(url, headers=local).json()[0]["released_at"] is not None


def test_section_manager_cannot_access_team_or_update_capacity(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    api.create(
        "users",
        {
            "subject": "chef-capacity",
            "display_name": "Chef",
            "email": "chef@example.test",
            "role_code": "CHEF_SECTION",
            "site_id": ctx["site"]["id"],
            "section_id": ctx["section"]["id"],
        },
    )
    headers = api.headers("chef-capacity")
    assert api.client.get("/api/v1/planning/team", headers=headers).status_code == 403
    assert (
        api.client.put(
            f"/api/v1/planning/team/{ctx['responsible']['id']}",
            headers=headers,
            json={"daily_hours": "8", "specialities": []},
        ).status_code
        == 403
    )
    assert (
        api.client.put(
            f"/api/v1/planning/team/{ctx['responsible']['id']}/months/2026-09-01",
            headers=headers,
            json={"percentage": "50"},
        ).status_code
        == 403
    )
    options = api.client.get("/api/v1/planning/filter-options", headers=headers)
    assert options.status_code == 200
    assert all("daily_hours" not in p and "months" not in p for p in options.json()["people"])


def test_complete_two_stage_document_workflow(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    study = api.create("studies", payload(ctx))
    for role, subject in (("CHEF_SECTION", "workflow-chef"), ("PILOTE_LOCAL", "workflow-local")):
        api.create(
            "users",
            {
                "subject": subject,
                "display_name": subject,
                "email": f"{subject}@example.test",
                "role_code": role,
                "site_id": ctx["site"]["id"],
                "section_id": ctx["section"]["id"],
            },
        )
    rp, chef, local = (
        api.headers("rp-studies"),
        api.headers("workflow-chef"),
        api.headers("workflow-local"),
    )
    types = api.client.get("/api/v1/document-types", headers=rp).json()["items"]
    url = f"/api/v1/studies/{study['id']}/documents"
    reservation = {
        "type_id": types[0]["id"],
        "title": "Gamme fictive",
        "change_reason": "Création",
        "content": {
            "purpose": "Essai",
            "operations": [
                {
                    "title": "Vérifier",
                    "instructions": "Mesurer",
                    "tools": ["Pied à coulisse"],
                    "controls": [
                        {
                            "characteristic": "Diamètre",
                            "expected_value": "10 mm",
                            "tolerance": "±0,1 mm",
                        }
                    ],
                }
            ],
        },
    }
    response = api.client.post(url, headers=rp, json=reservation)
    assert response.status_code == 201, response.text
    doc = response.json()
    version = doc["versions"][0]
    assert version["study_snapshot"]["title"] == study["title"]
    workflow_url = f"/api/v1/documents/{doc['id']}/versions/{version['id']}/workflow"
    body = {
        "expected_status": "BROUILLON",
        "expected_decisions": 0,
        "expected_revision": version["revision"],
        "action": "submit",
    }
    assert api.client.post(workflow_url, headers=rp, json=body).status_code == 200
    body = {"expected_status": "SOUMIS_VALIDATION", "expected_decisions": 1, "action": "approve"}
    assert api.client.post(workflow_url, headers=local, json=body).status_code == 403
    response = api.client.post(workflow_url, headers=chef, json=body)
    assert response.status_code == 200, response.text
    assert response.json()["versions"][0]["status"] == "SOUMIS_VALIDATION"
    assert api.client.post(workflow_url, headers=chef, json=body).status_code == 409
    body["expected_decisions"] = 2
    assert api.client.post(workflow_url, headers=api.headers(), json=body).status_code == 403
    response = api.client.post(workflow_url, headers=local, json=body)
    assert response.status_code == 200, response.text
    assert response.json()["versions"][0]["status"] == "VALIDE"
    body = {"expected_status": "VALIDE", "expected_decisions": 3, "action": "distribute"}
    assert api.client.post(workflow_url, headers=local, json=body).status_code == 403
    response = api.client.post(workflow_url, headers=rp, json=body)
    assert response.status_code == 200
    current = response.json()["versions"][0]
    assert current["status"] == "DIFFUSE"
    assert [d["action"] for d in current["decisions"]] == [
        "submit",
        "approve_section",
        "approve_local",
        "distribute",
    ]
    for format, signature in (("pdf", b"%PDF-"), ("docx", b"PK")):
        export = f"/api/v1/documents/{doc['id']}/versions/{version['id']}/export/{format}"
        assert api.client.get(export, headers=local).content.startswith(signature)
        assert api.client.get(export, headers=api.headers()).status_code == 403
    update = {k: v for k, v in reservation.items() if k != "type_id"}
    update["expected_version"] = 1
    response = api.client.post(f"/api/v1/documents/{doc['id']}/versions", headers=rp, json=update)
    assert response.status_code == 201, response.text
    new = response.json()["versions"][0]
    assert new["status"] == "BROUILLON" and new["decisions"] == []
    workflow_url = f"/api/v1/documents/{doc['id']}/versions/{new['id']}/workflow"
    assert (
        api.client.post(
            workflow_url,
            headers=rp,
            json={
                "expected_status": "BROUILLON",
                "expected_decisions": 0,
                "expected_revision": new["revision"],
                "action": "submit",
            },
        ).status_code
        == 200
    )
    rejected = api.client.post(
        workflow_url,
        headers=chef,
        json={
            "expected_status": "SOUMIS_VALIDATION",
            "expected_decisions": 1,
            "action": "reject",
            "comment": "Tolérance à préciser",
        },
    )
    assert rejected.status_code == 200
    assert rejected.json()["versions"][0]["status"] == "REFUSE"
    assert rejected.json()["versions"][1]["status"] == "DIFFUSE"
