from datetime import UTC, date, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI
from sqlalchemy import select

from app.modules.clients.models import ClientCommunication
from app.modules.studies.models import Study, StudyStatus
from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_transverse_scope_external_projection_exports_and_revocation(api: ApiFixture) -> None:
    context = create_study_context(api)
    organizations = [
        api.create("client-organizations", {"code": f"SC{i}", "label": f"Client {i}"})
        for i in range(2)
    ]
    super_data = {
        "subject": "super-reader",
        "display_name": "Lecteur transverse",
        "email": "super@example.test",
        "role_code": "SUPER_CLIENT",
    }
    user = api.create("users", super_data)
    api.create(
        "users",
        {
            "subject": "ordinary-client",
            "display_name": "Client ordinaire",
            "email": "client@example.test",
            "role_code": "CLIENT",
            "organization_id": organizations[0]["id"],
        },
    )
    studies = [api.create("studies", payload(context, title=f"=Étude {i}")) for i in range(4)]
    for index, study in enumerate(studies[:3]):
        response = api.client.put(
            f"/api/v1/client-links/{study['id']}",
            headers=api.headers(),
            json={"organization_id": organizations[index % 2]["id"]},
        )
        assert response.status_code == 200
    assert isinstance(api.client.app, FastAPI)
    with api.client.app.state.sessions() as session:
        done = session.get(Study, UUID(studies[2]["id"]))
        done.status_id = session.scalar(
            select(StudyStatus.id).where(StudyStatus.code == "TERMINEE")
        )
        active = session.get(Study, UUID(studies[0]["id"]))
        active.communicated_end_date = date.today() - timedelta(days=1)
        active.block_reason = "SECRET INTERNE"
        active.workflow_history = [{"internal_comment": "SECRET INTERNE"}]
        session.add(
            ClientCommunication(
                study_id=active.id, author_id=UUID(api.admin_id), comment="Message publié"
            )
        )
        session.commit()
    headers = api.headers("super-reader")
    route = "/api/v1/super-client"
    response = api.client.get(route + "/studies", headers=headers)
    assert response.status_code == 200, response.text
    rows = response.json()["items"]
    assert response.json()["total"] == 2
    assert {row["organization"] for row in rows} == {"Client 0", "Client 1"}
    assert "SECRET INTERNE" not in response.text
    for row in rows:
        assert (
            not {
                "site_id",
                "site",
                "section_id",
                "planned_hours",
                "consumed_hours",
                "remaining_hours",
                "workflow_history",
                "block_reason",
                "responsible_id",
            }
            & row.keys()
        )
    assert api.client.get(route + "/studies?limit=1&offset=1", headers=headers).json()["total"] == 2
    assert (
        api.client.get(
            route + f"/studies?organizations={organizations[1]['id']}", headers=headers
        ).json()["total"]
        == 1
    )
    for study in studies[2:]:
        assert api.client.get(route + f"/studies/{study['id']}", headers=headers).status_code == 404
        assert (
            api.client.post(
                route + "/export", headers=headers, json={"ids": [study["id"]]}
            ).status_code
            == 409
        )
        assert (
            api.client.post(
                route + "/review", headers=headers, json={"ids": [study["id"]]}
            ).status_code
            == 409
        )
    ids = [row["id"] for row in rows]
    export = api.client.post(route + "/export", headers=headers, json={"ids": ids})
    assert export.status_code == 200 and "text/csv" in export.headers["content-type"]
    assert "'=Étude" in export.text and "Message publié" in export.text
    assert "SECRET INTERNE" not in export.text and "planned_hours" not in export.text
    review = api.client.post(route + "/review", headers=headers, json={"ids": ids[::-1]})
    assert review.status_code == 200
    assert [s["id"] for s in review.json()["items"]] == ids[::-1]
    assert datetime.fromisoformat(review.json()["generated_at"]).date() == datetime.now(UTC).date()
    for subject in ("ordinary-client", "rp-studies", "central-test"):
        assert api.client.get(route + "/studies", headers=api.headers(subject)).status_code == 403
        assert (
            api.client.post(
                route + "/export", headers=api.headers(subject), json={"ids": ids}
            ).status_code
            == 403
        )
    assert api.client.get("/api/v1/client/studies", headers=headers).status_code == 403
    assert (
        api.client.post("/api/v1/studies", headers=headers, json=payload(context)).status_code
        == 403
    )
    assert api.client.get(f"/api/v1/studies/{ids[0]}", headers=headers).status_code == 403
    assert api.client.get("/api/v1/planning/central/load-plan", headers=headers).status_code == 403
    assert api.client.get("/api/v1/exports/etudes", headers=headers).status_code == 403
    assert (
        api.client.get(
            route + "/studies", headers={**api.headers(), "X-Test-Role": "SUPER_CLIENT"}
        ).status_code
        == 200
    )
    assert (
        api.client.post(
            route + "/export",
            headers={**api.headers(), "X-Test-Role": "SUPER_CLIENT"},
            json={"ids": ids},
        ).status_code
        == 200
    )
    assert (
        api.client.get(
            route + "/studies",
            headers={**api.headers("ordinary-client"), "X-Test-Role": "SUPER_CLIENT"},
        ).status_code
        == 403
    )
    result = api.client.put(
        f"/api/v1/users/{user['id']}",
        headers=api.headers(),
        json={**super_data, "is_active": False},
    )
    assert result.status_code == 200
    assert api.client.get(route + "/studies", headers=headers).status_code == 403


def test_inactive_organization_and_selection_constraints(api: ApiFixture) -> None:
    context = create_study_context(api)
    org = api.create(
        "client-organizations", {"code": "INACTIVE-SC", "label": "Organisme désactivable"}
    )
    api.create(
        "users",
        {
            "subject": "super-test",
            "display_name": "Super",
            "email": "super@example.test",
            "role_code": "SUPER_CLIENT",
        },
    )
    study = api.create("studies", payload(context))
    api.client.put(
        f"/api/v1/client-links/{study['id']}",
        headers=api.headers(),
        json={"organization_id": org["id"]},
    )
    headers = api.headers("super-test")
    assert (
        api.client.post(
            "/api/v1/super-client/review",
            headers=headers,
            json={"ids": [str(uuid4()) for _ in range(201)]},
        ).status_code
        == 422
    )
    assert (
        api.client.post(
            "/api/v1/super-client/export", headers=headers, json={"ids": [study["id"], study["id"]]}
        ).status_code
        == 422
    )
    response = api.client.put(
        f"/api/v1/client-organizations/{org['id']}",
        headers=api.headers(),
        json={"code": org["code"], "label": org["label"], "is_active": False},
    )
    assert response.status_code == 200, response.text
    assert api.client.get("/api/v1/super-client/studies", headers=headers).json()["total"] == 0
    assert (
        api.client.get(f"/api/v1/super-client/studies/{study['id']}", headers=headers).status_code
        == 404
    )
