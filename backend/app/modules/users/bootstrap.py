"""Create the first administrator under the same identity and write-lock rules as user
management.
"""

from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.modules.administration.repository import AuditRepository
from app.modules.users.models import User, UserProfile
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import UserRead, UserWrite
from app.modules.users.service import user_read


def bootstrap_administrator(session: Session, issuer: str, payload: UserWrite) -> UserRead:
    users = UserRepository(session)
    users.lock_writes()
    if users.page("", 0, 1)[1] != 0:
        raise DomainError(409, "L'initialisation est réservée à une base sans utilisateur")
    if not issuer:
        raise DomainError(422, "Configurer le fournisseur OIDC avant l'initialisation")
    user = User(
        id=uuid4(),
        issuer=issuer,
        subject=payload.subject,
        display_name=payload.display_name,
        email=payload.email,
        is_active=True,
    )
    users.add(user, UserProfile(user_id=user.id, role_code="ADMIN"))
    session.flush()
    result = user_read(users, user)
    AuditRepository(session).add(
        None, "bootstrap", "users", user.id, None, result.model_dump(mode="json")
    )
    session.commit()
    return result
