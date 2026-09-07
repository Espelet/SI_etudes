import csv
import io
import json
from copy import deepcopy
from datetime import UTC, datetime
from decimal import Decimal
from unittest.mock import Mock, patch
from uuid import uuid4
from zipfile import ZipFile

import pytest

import app.db.models  # noqa: F401
from app.core.errors import DomainError
from app.core.security import Actor
from app.db.base import Base
from app.modules.exports.formatting import csv_bytes
from app.modules.exports.service import ExportService
from app.modules.planning.reporting import StudyFilters
from tests.integration.test_studies import payload


def fixture() -> dict[str, list[dict[str, object]]]:
    ids = {
        k: {"id": uuid4()}
        for k in ("site", "section", "responsible", "park", "priority", "status", "skill")
    }
    data: dict[str, list[dict[str, object]]] = {
        t: []
        for t in Base.metadata.tables
        if not t.startswith("document") and t not in ("study_documents", "audit_logs")
    }
    now = datetime.now(UTC)
    study = payload(ids, title='=FORMULE; "éè"\nligne', planned_hours=Decimal("10"), nature="ETO")
    responsible = study.pop("responsible_id")
    skills = study.pop("required_skill_ids")
    study.update(id=uuid4(), consumed_hours=Decimal("2"), created_at=now, updated_at=now)
    data["studies"] = [study]
    data["study_assignments"] = [
        {"id": uuid4(), "study_id": study["id"], "responsible_id": responsible}
    ]
    data["study_required_skills"] = [
        {"study_id": study["id"], "skill_id": skills[0], "percentage": None}
    ]
    data["users"] = [
        {
            "id": responsible,
            "display_name": "RP inactif",
            "email": "rp@example.test",
            "issuer": "test",
            "subject": "rp",
            "is_active": False,
            "created_at": now,
        }
    ]
    data["user_profiles"] = [
        {
            "user_id": responsible,
            "role_code": "RESPONSABLE_PROJET",
            "site_id": ids["site"]["id"],
            "section_id": ids["section"]["id"],
            "daily_hours": Decimal("7.6"),
        }
    ]
    for table, key in [
        ("sites", "site"),
        ("sections", "section"),
        ("skills", "skill"),
        ("vehicle_parks", "park"),
        ("study_priorities", "priority"),
        ("study_statuses", "status"),
    ]:
        data[table] = [
            {
                "id": ids[key]["id"],
                "label": key,
                "code": "TERMINEE" if key == "status" else key,
                "priority": "P1",
            }
        ]
    return data


def test_source_csv_preserves_null_empty_text_and_escapes_formulas() -> None:
    values = [None, "", "\\N", "=1+1", " +2", "'texte", Decimal("-2.5"), 'a;"é\nligne']
    result = csv_bytes(["value"], [{"value": v} for v in values], source=True)
    assert result.startswith(b"\xef\xbb\xbf")
    rows = list(csv.reader(io.StringIO(result.decode("utf-8-sig")), delimiter=";"))
    assert [r[0] for r in rows[1:]] == [
        "\\N",
        "",
        "\\\\N",
        "'=1+1",
        "' +2",
        "''texte",
        "-2.5",
        'a;"é\nligne',
    ]


def test_archive_contains_completed_studies_inactive_users_and_no_documents() -> None:
    actor = Actor(
        uuid4(), frozenset({"exports.read", "planning.manage"}), "PILOTE_CENTRAL", "PILOTE_CENTRAL"
    )
    session = Mock()
    service = ExportService(session, actor)
    with (
        patch("app.modules.exports.service.lock_and_authorize"),
        patch("app.modules.exports.service.PlanningService.scope", return_value=(None, None)),
        patch.object(service.repo, "scope", return_value=fixture()),
    ):
        content, name, _ = service.export("archive", StudyFilters())
    assert name.endswith(".zip")
    with ZipFile(io.BytesIO(content)) as archive:
        assert {"etudes.csv", "utilisateurs.csv", "pointage.csv", "manifest.json"}.issubset(
            archive.namelist()
        )
        assert not any("document" in n for n in archive.namelist())
        rows = list(
            csv.DictReader(
                io.StringIO(archive.read("etudes.csv").decode("utf-8-sig")), delimiter=";"
            )
        )
        assert len(rows) == 1 and rows[0]["numero_etude"] == "ETU-0001"
        assert rows[0]["title"].startswith("'=")
        assert "documents_json" not in rows[0]
        assert not json.loads(archive.read("manifest.json"))["documents_inclus"]
    session.commit.assert_called_once()


def test_filters_keep_all_related_history_but_do_not_export_unrelated_people() -> None:
    data = fixture()
    service = ExportService(Mock(), Actor(uuid4(), frozenset(), "ADMIN", "ADMIN"))
    assert len(service.filter_bundle(deepcopy(data), StudyFilters(nature="ETO"))["studies"]) == 1
    assert service.filter_bundle(deepcopy(data), StudyFilters(client="introuvable"))["users"] == []
    with pytest.raises(DomainError) as error:
        service.filter_bundle(data, StudyFilters(site=uuid4()))
    assert error.value.status == 403


def test_export_permission_precedes_database_access() -> None:
    session = Mock()
    service = ExportService(
        session, Actor(uuid4(), frozenset({"planning.manage"}), "CHEF_SECTION", "CHEF_SECTION")
    )
    with pytest.raises(DomainError):
        service.export("archive", StudyFilters())
    session.execute.assert_not_called()
