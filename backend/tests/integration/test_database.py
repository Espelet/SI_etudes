import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.db.session import build_engine
from app.main import create_app
from app.modules.health.repository import HealthRepository

pytestmark = pytest.mark.integration


def test_real_database(database_settings: Settings) -> None:
    engine = build_engine(database_settings)
    try:
        assert HealthRepository(engine).is_available()
    finally:
        engine.dispose()
    with TestClient(create_app(database_settings)) as client:
        assert client.get("/api/v1/health").json() == {"status": "ok"}
