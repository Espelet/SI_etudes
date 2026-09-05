import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_password_is_redacted(settings: Settings) -> None:
    assert "synthetic-test-password" not in repr(settings)
    assert "synthetic-test-password" not in str(settings.database_url)


def test_invalid_port_rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(postgres_port=0)


def test_empty_password_rejected(settings: Settings) -> None:
    data = settings.model_dump()
    data["postgres_password"] = ""
    with pytest.raises(ValidationError):
        Settings.model_validate(data)
