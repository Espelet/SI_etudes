from typing import Any
from unittest.mock import patch

import pytest

from app.modules.administration.repository import AuditRepository
from tests.integration.conftest import ApiFixture

pytestmark = pytest.mark.integration


def user_payload(subject: str = "rp-test", role: str = "RESPONSABLE_PROJET") -> dict[str, Any]:
    return {
        "subject": subject,
        "display_name": "Responsable test",
        "email": "rp@example.test",
        "role_code": role,
        "is_active": True,
        "skill_ids": [],
    }


def editable(data: dict[str, Any]) -> dict[str, Any]:
    readonly = {
        "id",
        "issuer",
        "permissions",
        "actual_role_code",
        "effective_role_code",
        "role_testing_enabled",
        "testable_roles",
    }
    return {key: value for key, value in data.items() if key not in readonly}


def test_full_central_workflow_and_audit(api: ApiFixture) -> None:
    site = api.create("sites", {"code": "SITE_TEST", "label": "Site test"})
    section = api.create(
        "sections", {"code": "SEC_TEST", "label": "Section test", "site_id": site["id"]}
    )
    skill = api.create("skills", {"code": "SKILL_TEST", "label": "Compétence test"})
    payload = {
        **user_payload(),
        "site_id": site["id"],
        "section_id": section["id"],
        "skill_ids": [skill["id"]],
    }
    user = api.create("users", payload)
    assert user["role_code"] == "RESPONSABLE_PROJET"
    assert user["section_id"] == section["id"] and user["skill_ids"] == [skill["id"]]
    assert (
        api.client.get("/api/v1/users/me", headers=api.headers("rp-test")).json()["id"]
        == user["id"]
    )
    park = api.create(
        "vehicle-parks", {"code": "PARC_TEST", "label": "Parc test", "priority": "P1"}
    )
    updated = api.client.put(
        f"/api/v1/vehicle-parks/{park['id']}",
        headers=api.headers(),
        json={**editable(park), "priority": "P0"},
    )
    assert updated.status_code == 200
    history = api.client.get(
        f"/api/v1/audit-logs?resource=vehicle-parks&resource_id={park['id']}", headers=api.headers()
    ).json()
    assert history["total"] == 2
    change = next(item for item in history["items"] if item["action"] == "updated")
    assert change["before"]["priority"] == "P1"
    assert change["after"]["priority"] == "P0"
    assert change["actor_id"] == api.admin_id and change["created_at"]
    response = api.client.put(
        f"/api/v1/users/{user['id']}",
        headers=api.headers(),
        json={**payload, "role_code": "CHEF_SECTION"},
    )
    assert response.status_code == 200
    response = api.client.put(
        f"/api/v1/users/{user['id']}", headers=api.headers(), json={**payload, "is_active": False}
    )
    assert response.status_code == 200
    assert api.client.get("/api/v1/users/me", headers=api.headers("rp-test")).status_code == 403
    audit = api.client.get(
        f"/api/v1/audit-logs?resource=users&resource_id={user['id']}", headers=api.headers()
    ).json()
    assert audit["total"] == 3
    assert audit["items"][0]["before"]["role_code"] == "CHEF_SECTION"


@pytest.mark.parametrize(
    "role", ["RESPONSABLE_PROJET", "OPERATEUR_ATELIER", "CHEF_SECTION", "CHEF_BE", "PILOTE_LOCAL"]
)
def test_noncentral_roles_cannot_escalate_or_read_other_users(api: ApiFixture, role: str) -> None:
    user = api.create("users", user_payload("restricted", role))
    headers = {"Authorization": f"Bearer {api.token('restricted', roles=['PILOTE_CENTRAL'])}"}
    assert api.client.get("/api/v1/users/me", headers=headers).status_code == 200
    assert api.client.get("/api/v1/sites", headers=headers).status_code == 200
    for endpoint in ("users", "roles", "audit-logs"):
        assert api.client.get(f"/api/v1/{endpoint}", headers=headers).status_code == 403
    for resource in (
        "sites",
        "skills",
        "sections",
        "vehicle-parks",
    ):
        assert (
            api.client.post(
                f"/api/v1/{resource}", headers=headers, json={"code": "NO", "label": "Interdit"}
            ).status_code
            == 403
        )
    assert (
        api.client.put(
            f"/api/v1/users/{user['id']}",
            headers=headers,
            json=user_payload("restricted", "PILOTE_CENTRAL"),
        ).status_code
        == 403
    )


def test_central_can_test_another_role_without_changing_profile(api: ApiFixture) -> None:
    headers = {**api.headers(), "X-Test-Role": "RESPONSABLE_PROJET"}
    me = api.client.get("/api/v1/users/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["actual_role_code"] == "PILOTE_CENTRAL"
    assert me.json()["effective_role_code"] == "RESPONSABLE_PROJET"
    assert "users.manage" not in me.json()["permissions"]
    assert api.client.get("/api/v1/users", headers=headers).status_code == 403

    user = api.create("users", user_payload("role-test", "RESPONSABLE_PROJET"))
    forbidden = {
        **api.headers("role-test"),
        "X-Test-Role": "PILOTE_CENTRAL",
    }
    assert api.client.get("/api/v1/users/me", headers=forbidden).status_code == 403
    assert user["role_code"] == "RESPONSABLE_PROJET"


@pytest.mark.parametrize(
    "claims",
    [
        {"aud": "other"},
        {"iss": "https://other.test"},
        {"exp": 1},
        {"iat": 9999999999},
        {"sub": ""},
        {"typ": "ID"},
    ],
)
def test_invalid_tokens_rejected(api: ApiFixture, claims: dict[str, Any]) -> None:
    token = api.token(**claims)
    response = api.client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_missing_unknown_and_forged_identity(api: ApiFixture) -> None:
    assert api.client.get("/api/v1/users").status_code == 401
    assert api.client.get("/api/v1/users/me", headers=api.headers("unknown")).status_code == 403
    token = api.token()
    head, body, signature = token.split(".")
    signature = ("A" if signature[0] != "A" else "B") + signature[1:]
    response = api.client.get(
        "/api/v1/users/me", headers={"Authorization": f"Bearer {head}.{body}.{signature}"}
    )
    assert response.status_code == 401


def test_references_consistency_duplicates_and_archiving(api: ApiFixture) -> None:
    site = api.create("sites", {"code": "SITE", "label": "Site"})
    second_site = api.create("sites", {"code": "SECOND", "label": "Autre site"})
    section = api.create("sections", {"code": "SECTION", "label": "Section", "site_id": site["id"]})
    inconsistent = {
        **user_payload(),
        "site_id": second_site["id"],
        "section_id": section["id"],
    }
    assert (
        api.client.post("/api/v1/users", headers=api.headers(), json=inconsistent).status_code
        == 422
    )
    assert (
        api.client.post(
            "/api/v1/sites", headers=api.headers(), json={"code": "SITE", "label": "Doublon"}
        ).status_code
        == 409
    )
    assert (
        api.client.put(
            f"/api/v1/sites/{site['id']}",
            headers=api.headers(),
            json={**editable(site), "is_active": False},
        ).status_code
        == 409
    )
    assert (
        api.client.post(
            "/api/v1/vehicle-parks",
            headers=api.headers(),
            json={"code": "PARK", "label": "Priorité invalide", "priority": "P7"},
        ).status_code
        == 422
    )
    skill = api.create("skills", {"code": "OLD", "label": "Ancienne"})
    assert (
        api.client.put(
            f"/api/v1/skills/{skill['id']}",
            headers=api.headers(),
            json={**editable(skill), "is_active": False},
        ).status_code
        == 200
    )
    assert (
        api.client.post(
            "/api/v1/users",
            headers=api.headers(),
            json={**user_payload(), "skill_ids": [skill["id"]]},
        ).status_code
        == 422
    )


def test_last_administrator_and_immutable_subject(api: ApiFixture) -> None:
    admin = api.client.get("/api/v1/users/me", headers=api.headers()).json()
    for change in ({"is_active": False}, {"role_code": "RESPONSABLE_PROJET"}):
        response = api.client.put(
            f"/api/v1/users/{api.admin_id}",
            headers=api.headers(),
            json={**editable(admin), **change},
        )
        assert response.status_code == 409
    response = api.client.put(
        f"/api/v1/users/{api.admin_id}",
        headers=api.headers(),
        json={**editable(admin), "subject": "changed"},
    )
    assert response.status_code == 422


def test_atomic_audit_and_no_audit_for_rejected_or_unchanged_write(api: ApiFixture) -> None:
    user = api.create("users", user_payload())
    history_url = f"/api/v1/audit-logs?resource=users&resource_id={user['id']}"
    before = api.client.get(history_url, headers=api.headers()).json()["total"]
    assert (
        api.client.put(
            f"/api/v1/users/{user['id']}", headers=api.headers(), json=editable(user)
        ).status_code
        == 200
    )
    assert (
        api.client.post("/api/v1/users", headers=api.headers(), json=user_payload()).status_code
        == 409
    )
    with patch.object(AuditRepository, "add", side_effect=RuntimeError("audit unavailable")):
        with pytest.raises(RuntimeError, match="audit unavailable"):
            api.client.put(
                f"/api/v1/users/{user['id']}",
                headers=api.headers(),
                json={**editable(user), "display_name": "Non enregistré"},
            )
    assert (
        api.client.get("/api/v1/users/me", headers=api.headers("rp-test")).json()["display_name"]
        == user["display_name"]
    )
    assert api.client.get(history_url, headers=api.headers()).json()["total"] == before


def test_pagination_bounds_and_search(api: ApiFixture) -> None:
    api.create("users", user_payload())
    result = api.client.get("/api/v1/users?q=Responsable&limit=1", headers=api.headers()).json()
    assert result["total"] == 1 and len(result["items"]) == 1
    assert api.client.get("/api/v1/users?limit=201", headers=api.headers()).status_code == 422
    assert api.client.get("/api/v1/audit-logs?offset=-1", headers=api.headers()).status_code == 422
