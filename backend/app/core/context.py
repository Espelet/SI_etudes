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
        yield RequestContext(session, actor, request.app.state.settings)


Context = Annotated[RequestContext, Depends(get_context)]
