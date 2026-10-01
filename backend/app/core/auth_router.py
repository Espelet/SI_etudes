"""Expose public OIDC discovery settings; never return credentials or signing secrets."""

from typing import cast

from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.core.config import Settings

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


class AuthConfig(BaseModel):
    enabled: bool
    authority: str
    client_id: str
    scope: str = "openid profile email"


@router.get("/config")
def config(request: Request) -> AuthConfig:
    settings = cast(Settings, request.app.state.settings)
    return AuthConfig(
        enabled=bool(settings.oidc_issuer and settings.oidc_jwks_url),
        authority=settings.oidc_issuer,
        client_id=settings.oidc_client_id,
    )
