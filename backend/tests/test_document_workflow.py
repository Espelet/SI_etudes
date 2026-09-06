from datetime import UTC, datetime
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest
from docx import Document

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.documents.docx import generate_docx
from app.modules.documents.pdf import generate_pdf
from app.modules.documents.schemas import (
    DecisionRead,
    DocumentContent,
    DocumentRead,
    OperationWrite,
    VersionRead,
    WorkflowWrite,
)
from app.modules.documents.service import DocumentService


def document_fixture() -> DocumentRead:
    now, author = datetime.now(UTC), uuid4()
    return DocumentRead(
        id=uuid4(),
        study_id=uuid4(),
        type_id=uuid4(),
        type_label="Gamme",
        type_code="GAMME",
        number="DOC-00000001",
        reserved_by_id=author,
        reserved_at=now,
        released_at=None,
        release_reason=None,
        can_release=True,
        can_version=True,
        versions=[
            VersionRead(
                id=uuid4(),
                version=1,
                title="Réparation fictive <&>",
                description="Essai",
                change_reason="Création",
                created_by_id=author,
                created_at=now,
                study_snapshot={"title": "Étude figée", "author_name": "RP de test"},
                content=DocumentContent(
                    operations=[
                        OperationWrite(
                            title="Démonter", instructions="Contrôler <&>", tools=["Clé test"]
                        )
                    ]
                ),
            )
        ],
    )


def actor(role: str) -> Actor:
    permissions = {"documents.read"}
    if role in ("RESPONSABLE_PROJET", "CHEF_SECTION"):
        permissions.add("documents.manage")
    if role in ("CHEF_SECTION", "PILOTE_LOCAL"):
        permissions.add("documents.validate")
    if role == "PILOTE_CENTRAL":
        permissions.clear()
    return Actor(uuid4(), frozenset(permissions), role, role)


def test_two_successive_validations_then_distribution_and_refusal() -> None:
    version = document_fixture().versions[0]
    rp = DocumentService(Mock(), actor("RESPONSABLE_PROJET"))
    chef = DocumentService(Mock(), actor("CHEF_SECTION"))
    local = DocumentService(Mock(), actor("PILOTE_LOCAL"))
    assert rp.actions(version, False) == ["submit"]
    version.status = "SOUMIS_VALIDATION"
    assert local.actions(version, False) == []
    assert chef.actions(version, False) == ["approve", "reject"]
    version.decisions = [
        DecisionRead(
            id=uuid4(),
            actor_id=uuid4(),
            actor_name="Chef",
            action="approve_section",
            previous_status=version.status,
            next_status=version.status,
            comment="Accord",
            created_at=datetime.now(UTC),
        )
    ]
    assert chef.actions(version, False) == []
    assert local.actions(version, False) == ["approve", "reject"]
    version.status = "VALIDE"
    assert rp.actions(version, False) == ["distribute"]
    assert local.actions(version, False) == []
    assert rp.actions(version, True) == []
    for status in ("REFUSE", "DIFFUSE"):
        version.status = status
        assert rp.actions(version, False) == []


def test_workflow_records_decision_and_rejects_stale_view() -> None:
    document = document_fixture()
    version = document.versions[0]
    version.allowed_actions = ["submit"]
    session = Mock()
    service = DocumentService(session, actor("RESPONSABLE_PROJET"))
    service.repo = Mock()
    service.repo.get.return_value = SimpleNamespace(id=document.id, study_id=document.study_id)
    row = SimpleNamespace(id=version.id, status="BROUILLON")
    service.repo.versions.return_value = [row]
    with (
        patch.object(service, "lock"),
        patch.object(service, "authorize"),
        patch.object(service, "read", return_value=document),
    ):
        service.workflow(
            document.id,
            version.id,
            WorkflowWrite(
                expected_status="BROUILLON",
                expected_decisions=0,
                expected_revision=version.revision,
                action="submit",
            ),
        )
        assert row.status == "SOUMIS_VALIDATION"
        decision = service.repo.add.call_args.args[0]
        assert decision.actor_id == service.actor.id
        assert decision.previous_status == "BROUILLON"
        assert decision.next_status == "SOUMIS_VALIDATION"
        session.commit.assert_called_once()
        with pytest.raises(DomainError) as error:
            service.workflow(
                document.id,
                version.id,
                WorkflowWrite(expected_status="BROUILLON", expected_decisions=1, action="submit"),
            )
        assert error.value.status == 409


def test_wrong_reviewer_and_missing_refusal_reason_do_not_write() -> None:
    document = document_fixture()
    version = document.versions[0]
    version.status = "SOUMIS_VALIDATION"
    session = Mock()
    service = DocumentService(session, actor("PILOTE_LOCAL"))
    service.repo = Mock()
    service.repo.get.return_value = SimpleNamespace(id=document.id, study_id=document.study_id)
    with (
        patch.object(service, "lock"),
        patch.object(service, "authorize"),
        patch.object(service, "read", return_value=document),
    ):
        with pytest.raises(DomainError) as error:
            service.workflow(
                document.id,
                version.id,
                WorkflowWrite(
                    expected_status="SOUMIS_VALIDATION", expected_decisions=0, action="approve"
                ),
            )
        assert error.value.status == 403
        version.allowed_actions = ["reject"]
        with pytest.raises(DomainError) as error:
            service.workflow(
                document.id,
                version.id,
                WorkflowWrite(
                    expected_status="SOUMIS_VALIDATION", expected_decisions=0, action="reject"
                ),
            )
        assert error.value.status == 422
    service.repo.add.assert_not_called()
    session.commit.assert_not_called()


@pytest.mark.parametrize(
    "code",
    ["GAMME", "PLAN_CONTROLE", "LISTE_OUTILLAGES", "DRC", "RAC", "PLAN_DEFINITION", "CUSTOM"],
)
def test_pdf_and_docx_templates_render_structured_data(code: str) -> None:
    document = document_fixture()
    document.type_code = code
    version = document.versions[0]
    word = generate_docx(document, version)
    text = "\n".join(p.text for p in Document(BytesIO(word)).paragraphs)
    assert "Étude figée" in text
    assert "Réparation fictive <&>" in text
    assert "Clé test" in text
    assert "DOCUMENT NON DIFFUSÉ" in text
    assert "{{" not in text
    pdf = generate_pdf(document, version)
    assert pdf.startswith(b"%PDF-")
    assert b"%%EOF" in pdf[-20:]


def test_central_cannot_export_even_known_document_id() -> None:
    service = DocumentService(Mock(), actor("PILOTE_CENTRAL"))
    service.repo = Mock()
    with pytest.raises(DomainError) as error:
        service.export(uuid4(), uuid4(), "pdf")
    assert error.value.status == 403
    service.repo.get.assert_not_called()


def test_draft_save_keeps_index_and_rejects_stale_or_locked_version() -> None:
    from app.modules.documents.schemas import DraftWrite

    document = document_fixture()
    document.can_edit_draft = True
    current = document.versions[0]
    current.revision = "a" * 64
    session = Mock()
    service = DocumentService(session, actor("RESPONSABLE_PROJET"))
    service.repo = Mock()
    service.repo.get.return_value = SimpleNamespace(id=document.id, study_id=document.study_id)
    row = SimpleNamespace(id=current.id, version=1, content={})
    service.repo.versions.return_value = [row]
    content = DocumentContent(operations=[OperationWrite(title="Travail en cours")])
    with (
        patch.object(service, "lock"),
        patch.object(service, "authorize"),
        patch.object(service, "read", return_value=document),
    ):
        service.save_draft(
            document.id, current.id, DraftWrite(expected_revision=current.revision, content=content)
        )
        assert row.version == 1
        assert row.content["operations"][0]["instructions"] == ""
        service.repo.add.assert_not_called()
        session.commit.assert_called_once()
        with pytest.raises(DomainError) as stale:
            service.save_draft(
                document.id, current.id, DraftWrite(expected_revision="b" * 64, content=content)
            )
        assert stale.value.status == 409
        document.can_edit_draft = False
        with pytest.raises(DomainError) as locked:
            service.save_draft(
                document.id,
                current.id,
                DraftWrite(expected_revision=current.revision, content=content),
            )
        assert locked.value.status == 409
