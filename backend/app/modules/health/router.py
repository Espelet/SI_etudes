"""HTTP routes for service availability; delegate processing to services and preserve response
contracts.
"""

from typing import Annotated, cast

from fastapi import APIRouter, Depends, Request, Response

from app.modules.health.schemas import HealthResponse
from app.modules.health.service import HealthService

router = APIRouter(prefix="/api/v1", tags=["health"])


def get_health_service(request: Request) -> HealthService:
    return cast(HealthService, request.app.state.health_service)


@router.get("/health", responses={503: {"model": HealthResponse}})
def health(
    response: Response,
    service: Annotated[HealthService, Depends(get_health_service)],
) -> HealthResponse:
    result = service.check()
    if result.status == "unavailable":
        response.status_code = 503
    return result
