"""HTTP routes for permission-scoped data exports; delegate processing to services and preserve
response contracts.
"""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response

from app.core.context import Context
from app.modules.exports.service import ExportService
from app.modules.planning.reporting import StudyFilters

router = APIRouter(prefix="/api/v1/exports", tags=["exports"])


@router.get("/{kind}")
def download(
    kind: Literal["etudes", "utilisateurs", "pointage", "archive"],
    ctx: Context,
    filters: Annotated[StudyFilters, Depends()],
    start_date: date | None = None,
    end_date: date | None = None,
) -> Response:
    data, filename, media_type = ExportService(ctx.session, ctx.actor).export(
        kind, filters, start_date, end_date
    )
    return Response(
        data,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
