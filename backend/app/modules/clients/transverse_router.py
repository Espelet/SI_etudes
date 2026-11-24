"""Read-only cross-organization endpoints for Super Client portfolios, reviews and CSV exports."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response

from app.core.context import Context
from app.modules.clients.transverse_schemas import (
    ExternalSelection,
    ReviewRead,
    TransverseFilters,
    TransversePage,
    TransverseStudy,
)
from app.modules.clients.transverse_service import TransverseService

router = APIRouter(prefix="/api/v1/super-client", tags=["super-client"])


@router.get("/studies")
def studies(ctx: Context, filters: Annotated[TransverseFilters, Query()]) -> TransversePage:
    return TransverseService(ctx.session, ctx.actor).page(filters)


@router.get("/studies/{study_id}")
def study(ctx: Context, study_id: UUID) -> TransverseStudy:
    return TransverseService(ctx.session, ctx.actor).get(study_id)


@router.post("/export")
def export(ctx: Context, payload: ExternalSelection) -> Response:
    return Response(
        TransverseService(ctx.session, ctx.actor).export(payload),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="portefeuille-externe.csv"'},
    )


@router.post("/review")
def review(ctx: Context, payload: ExternalSelection) -> ReviewRead:
    return TransverseService(ctx.session, ctx.actor).review(payload)
