"""HTTP routes for client organizations and external studies; delegate processing to services and
preserve response contracts.
"""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.context import Context
from app.modules.clients.schemas import (
    ClientFilters,
    ClientIntake,
    ClientPage,
    ClientStudy,
    IntakeQualification,
    IntakeRead,
    OrganizationLink,
)
from app.modules.clients.service import ClientService

router = APIRouter(prefix="/api/v1", tags=["clients"])


@router.get("/client/options")
def options(ctx: Context) -> dict[str, object]:
    return ClientService(ctx.session, ctx.actor).options()


@router.get("/client/studies")
def studies(ctx: Context, filters: Annotated[ClientFilters, Query()]) -> ClientPage:
    return ClientService(ctx.session, ctx.actor).page(filters)


@router.get("/client/studies/{study_id}")
def study(study_id: UUID, ctx: Context) -> ClientStudy:
    return ClientService(ctx.session, ctx.actor).get(study_id)


@router.post("/client/studies", status_code=201)
def create(payload: ClientIntake, ctx: Context) -> ClientStudy:
    return ClientService(ctx.session, ctx.actor).create(payload)


@router.get("/client-intake")
def intake(ctx: Context) -> list[IntakeRead]:
    return ClientService(ctx.session, ctx.actor).intake()


@router.put("/client-intake/{study_id}")
def qualify(study_id: UUID, payload: IntakeQualification, ctx: Context) -> dict[str, str]:
    ClientService(ctx.session, ctx.actor).qualify(study_id, payload)
    return {"status": "ok"}


@router.put("/client-links/{study_id}")
def link(study_id: UUID, payload: OrganizationLink, ctx: Context) -> dict[str, str]:
    ClientService(ctx.session, ctx.actor).link(study_id, payload.organization_id)
    return {"status": "ok"}
