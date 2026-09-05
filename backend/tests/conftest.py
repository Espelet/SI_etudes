import os
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def settings() -> Settings:
    return Settings(
        _env_file=None,
        postgres_user="test",
        postgres_password=SecretStr("synthetic-test-password"),
        postgres_db="si_etudes_test",
    )


@pytest.fixture
def client(settings: Settings) -> Iterator[TestClient]:
    with TestClient(create_app(settings)) as client:
        yield client


@pytest.fixture
def database_settings() -> Settings:
    if os.environ.get("RUN_INTEGRATION") != "1":
        pytest.skip("Set RUN_INTEGRATION=1 with a dedicated PostgreSQL test database")
    settings = Settings()
    if not settings.postgres_db.endswith("_test"):
        pytest.fail("Integration tests require a database name ending in _test")
    return settings
