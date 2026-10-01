"""Coordinate validation, permissions and domain operations for service availability."""

from app.modules.health.repository import HealthRepository
from app.modules.health.schemas import HealthResponse


class HealthService:
    def __init__(self, repository: HealthRepository) -> None:
        self.repository = repository

    def check(self) -> HealthResponse:
        return HealthResponse(status="ok" if self.repository.is_available() else "unavailable")
