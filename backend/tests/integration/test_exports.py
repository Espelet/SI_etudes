import csv
import io
import json
from zipfile import ZipFile

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_exports_scope_filters_documents_and_inactive_users(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    site = api.create("sites", {"code": "EXPORT_OTHER", "label": "Autre site"})
    for subject, role, target in [
        ("export-local", "PILOTE_LOCAL", ctx["site"]["id"]),
        ("export-central", "PILOTE_CENTRAL", None),
        ("export-other", "PILOTE_LOCAL", site["id"]),
    ]:
        api.create(
            "users",
            {
                "subject": subject,
                "display_name": subject,
                "email": f"{subject}@example.test",
                "role_code": role,
                "site_id": target,
            },
        )
    created = api.create("studies", payload(ctx, nature="ETO"))
    assert (
        api.client.get("/api/v1/exports/archive", headers=api.headers("rp-studies")).status_code
        == 403
    )
    for subject, count, docs in [
        ("export-local", 1, True),
        ("export-central", 1, False),
        ("export-other", 0, True),
    ]:
        response = api.client.get("/api/v1/exports/archive", headers=api.headers(subject))
        assert response.status_code == 200, response.text
        assert response.headers["cache-control"] == "no-store"
        with ZipFile(io.BytesIO(response.content)) as archive:
            rows = list(
                csv.DictReader(
                    io.StringIO(archive.read("etudes.csv").decode("utf-8-sig")), delimiter=";"
                )
            )
            assert len(rows) == count
            manifest = json.loads(archive.read("manifest.json"))
            assert manifest["documents_inclus"] == docs
            assert ("sources/document_versions.csv" in archive.namelist()) == docs
    response = api.client.get(
        "/api/v1/exports/etudes?nature=RAC", headers=api.headers("export-local")
    )
    assert response.status_code == 200
    assert (
        len(list(csv.DictReader(io.StringIO(response.content.decode("utf-8-sig")), delimiter=";")))
        == 0
    )
    assert (
        api.client.get(
            f"/api/v1/exports/etudes?site={site['id']}", headers=api.headers("export-local")
        ).status_code
        == 403
    )
    assert (
        api.client.get(
            "/api/v1/exports/etudes", headers=api.headers("export-central")
        ).content.count(created["reference"].encode())
        == 1
    )


def test_distribution_integrity_is_enforced_at_transaction_boundary(api: ApiFixture) -> None:
    from decimal import Decimal
    from uuid import UUID

    from sqlalchemy import text
    from sqlalchemy.exc import DBAPIError

    from app.modules.studies.models import StudyRequiredSkill

    ctx = create_study_context(api)
    created = api.create("studies", payload(ctx))
    # Dedicated connection/savepoint from the integration fixture, no operational data.
    from typing import Any, cast

    with cast(Any, api.client.app).state.sessions() as session:
        link = session.get(StudyRequiredSkill, (UUID(created["id"]), UUID(ctx["skill"]["id"])))
        assert link is not None and link.percentage is None
        link.percentage = Decimal(50)
        session.flush()
        with pytest.raises(DBAPIError):
            session.execute(text("SET CONSTRAINTS study_distribution_complete IMMEDIATE"))
        session.rollback()
