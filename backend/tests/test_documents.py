from unittest.mock import Mock, patch
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.documents.schemas import NextVersionWrite, ReserveWrite
from app.modules.documents.service import DocumentService


def test_document_requests_require_reason_and_explicit_version() -> None:
    with pytest.raises(ValidationError):
        NextVersionWrite(title="Plan", change_reason="  ", expected_version=1)
    with pytest.raises(ValidationError):
        NextVersionWrite(title="Plan", change_reason="Correction", expected_version=0)


def test_invalid_type_never_reserves_a_number() -> None:
    session = Mock()
    actor = Actor(
        uuid4(),
        frozenset({"documents.manage", "documents.read"}),
        "RESPONSABLE_PROJET",
        "RESPONSABLE_PROJET",
    )
    service = DocumentService(session, actor)
    service.repo = Mock()
    service.repo.type.return_value = None
    with (
        patch("app.modules.documents.service.lock_and_authorize"),
        patch("app.modules.documents.service.StudyService.get"),
    ):
        with pytest.raises(DomainError) as error:
            service.reserve(
                uuid4(), ReserveWrite(type_id=uuid4(), title="Plan", change_reason="Création")
            )
    assert error.value.status == 422
    service.repo.add.assert_not_called()
    session.commit.assert_not_called()


def test_unauthorized_document_access_stops_before_study_read() -> None:
    service = DocumentService(
        Mock(), Actor(uuid4(), frozenset(), "OPERATEUR_ATELIER", "OPERATEUR_ATELIER")
    )
    with patch("app.modules.documents.service.StudyService.get") as study:
        with pytest.raises(DomainError):
            service.page(uuid4())
    study.assert_not_called()


def test_only_reserver_can_release_and_released_number_cannot_be_released_twice() -> None:
    from types import SimpleNamespace

    from app.modules.documents.schemas import ReleaseWrite

    actor = Actor(
        uuid4(),
        frozenset({"documents.manage", "documents.read"}),
        "RESPONSABLE_PROJET",
        "RESPONSABLE_PROJET",
    )
    session = Mock()
    service = DocumentService(session, actor)
    service.repo = Mock()
    document = SimpleNamespace(study_id=uuid4(), number_id=1)
    number = SimpleNamespace(reserved_by_id=uuid4(), released_at=None)
    service.repo.get.return_value = document
    service.repo.number.return_value = number
    with (
        patch("app.modules.documents.service.lock_and_authorize"),
        patch.object(service, "authorize"),
    ):
        with pytest.raises(DomainError) as forbidden:
            service.release(uuid4(), ReleaseWrite(reason="Inutile"))
        assert forbidden.value.status == 403
        number.reserved_by_id = actor.id
        number.released_at = "already-released"
        with pytest.raises(DomainError) as duplicate:
            service.release(uuid4(), ReleaseWrite(reason="Inutile"))
        assert duplicate.value.status == 409
    session.commit.assert_not_called()
