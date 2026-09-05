from collections.abc import Iterator
from dataclasses import dataclass
from typing import Annotated, cast

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.core.errors import DomainError
from app.core.security import Actor, authenticate
from app.modules.users.repository import UserRepository

bearer = HTTPBearer(auto_error=False)


@dataclass
class RequestContext:
    session: Session
    actor: Actor
    settings: Settings


def get_context(
    request: Request, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]
) -> Iterator[RequestContext]:
    if credentials is None:
        raise DomainError(401, "Connexion requise")
    factory = cast(sessionmaker[Session], request.app.state.sessions)
    with factory() as session:
        actor = authenticate(
            request.app.state.verifier, UserRepository(session), credentials.credentials
        )
        requested_role = request.headers.get("X-Test-Role")
        settings = request.app.state.settings
        if requested_role and settings.role_testing_enabled:
            if actor.actual_role_code != "PILOTE_CENTRAL":
                raise DomainError(
                    403, "L’emprunt de rôle est réservé au pilote central en développement"
                )
            users = UserRepository(session)
            if requested_role not in {role.code for role in users.roles()}:
                raise DomainError(422, "Profil de test inconnu")
            actor = Actor(
                actor.id,
                users.permissions(requested_role),
                requested_role,
                actor.actual_role_code,
                True,
            )
        elif settings.role_testing_enabled and actor.actual_role_code == "PILOTE_CENTRAL":
            actor = Actor(
                actor.id,
                actor.permissions,
                actor.role_code,
                actor.actual_role_code,
                True,
            )
        yield RequestContext(session, actor, request.app.state.settings)


Context = Annotated[RequestContext, Depends(get_context)]
