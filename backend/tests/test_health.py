from unittest.mock import Mock, patch

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.exc import OperationalError

from app.main import app
from app.modules.health.repository import HealthRepository
from app.modules.health.router import get_health_service
from app.modules.health.service import HealthService


@pytest.mark.parametrize("available,code,status", [(True, 200, "ok"), (False, 503, "unavailable")])
def test_health(client: TestClient, available: bool, code: int, status: str) -> None:
    with patch.object(HealthRepository, "is_available", return_value=available):
        response = client.get("/api/v1/health")
    assert response.status_code == code
    assert response.json() == {"status": status}


def test_repository_handles_connection_failure() -> None:
    engine = Mock(spec=Engine)
    engine.connect.side_effect = OperationalError("SELECT 1", {}, Exception("private detail"))
    assert HealthRepository(engine).is_available() is False


async def test_public_health_over_asgi() -> None:
    repository = Mock(spec=HealthRepository)
    repository.is_available.return_value = True
    app.dependency_overrides[get_health_service] = lambda: HealthService(repository)
    try:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            response = await client.get("/api/v1/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}
    finally:
        app.dependency_overrides.clear()
