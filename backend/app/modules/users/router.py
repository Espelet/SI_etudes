"""HTTP routes for users, roles and permissions; delegate processing to services and preserve
response contracts.
"""

from uuid import UUID

from fastapi import APIRouter, Query

from app.core.context import Context
from app.modules.users.schemas import MeRead, RoleRead, UserPage, UserRead, UserWrite
from app.modules.users.service import UserService

router = APIRouter(prefix="/api/v1", tags=["users"])


def service(ctx: Context) -> UserService:
    return UserService(ctx.session, ctx.actor, ctx.settings.oidc_issuer)


@router.get("/users/me")
def me(ctx: Context) -> MeRead:
    return service(ctx).me()


@router.post("/users/me/test-data")
def prepare_test_data(ctx: Context) -> dict[str, int]:
    return service(ctx).prepare_test_data(ctx.settings)


@router.get("/roles")
def roles(ctx: Context) -> list[RoleRead]:
    return service(ctx).roles()


@router.get("/users")
def users(
    ctx: Context,
    q: str = Query(default="", max_length=160),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
) -> UserPage:
    return service(ctx).page(q, offset, limit)


@router.post("/users", status_code=201)
def create_user(payload: UserWrite, ctx: Context) -> UserRead:
    return service(ctx).save(payload)


@router.put("/users/{user_id}")
def update_user(user_id: UUID, payload: UserWrite, ctx: Context) -> UserRead:
    return service(ctx).save(payload, user_id)
