"""Verify bearer tokens and enforce effective permissions, including serialized write
authorization.
"""

from dataclasses import dataclass
from uuid import UUID

import jwt
from jwt import PyJWKClient

from app.core.config import Settings
from app.core.errors import DomainError
from app.modules.users.repository import UserRepository


@dataclass(frozen=True)
class Actor:
    id: UUID
    permissions: frozenset[str]
    role_code: str
    actual_role_code: str
    can_test_roles: bool = False

    def require(self, permission: str) -> None:
        if permission not in self.permissions:
            raise DomainError(403, "Action non autorisée")


class TokenVerifier:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.keys = (
            PyJWKClient(settings.oidc_jwks_url, timeout=5) if settings.oidc_jwks_url else None
        )

    def identity(self, token: str) -> tuple[str, str]:
        if self.keys is None:
            raise DomainError(503, "La connexion n'est pas disponible")
        try:
            key = self.keys.get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                key.key,
                algorithms=["RS256"],
                issuer=self.settings.oidc_issuer,
                audience=self.settings.oidc_audience,
                options={"require": ["exp", "iat", "sub", "iss", "aud"]},
            )
            subject = claims["sub"]
            if not isinstance(subject, str) or not subject or len(subject) > 255:
                raise jwt.InvalidTokenError("Invalid subject")
            # The browser must send the API access token, never an ID token.
            if claims.get("typ") not in (None, "Bearer", "at+jwt"):
                raise jwt.InvalidTokenError("Invalid token type")
            return self.settings.oidc_issuer, subject
        except jwt.PyJWKClientConnectionError as exc:
            raise DomainError(503, "Le service de connexion est indisponible") from exc
        except jwt.PyJWTError as exc:
            raise DomainError(401, "Session invalide ou expirée") from exc


def authenticate(verifier: TokenVerifier, users: UserRepository, token: str) -> Actor:
    issuer, subject = verifier.identity(token)
    user = users.by_identity(issuer, subject)
    if user is None or not user.is_active:
        raise DomainError(403, "Compte non habilité ou désactivé")
    profile = users.profile(user.id)
    return Actor(
        user.id, users.permissions(profile.role_code), profile.role_code, profile.role_code
    )


def lock_and_authorize(users: UserRepository, actor: Actor, permission: str) -> None:
    actor.require(permission)
    users.lock_writes()
    # Recheck after taking the lock: the account or its permissions may have changed
    # since request authentication. The effective test role never grants extra writes.
    user = users.get(actor.id)
    if user is None or not user.is_active:
        raise DomainError(403, "Compte non habilité ou désactivé")
    role_code = users.profile(user.id).role_code
    Actor(user.id, users.permissions(role_code), role_code, role_code).require(permission)
