"""HTTP routes for activity categories and time entries; delegate processing to services and
preserve response contracts.
"""

from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.context import Context
from app.modules.time_tracking.schemas import (
    DashboardStudy,
    TimeEntryPage,
    TimeEntryRead,
    TimeEntryWrite,
)
from app.modules.time_tracking.service import TimeTrackingService
from app.modules.time_tracking.weekly import WeeklyTimeService, WeekRead, WeekWrite

router = APIRouter(prefix="/api/v1", tags=["time tracking"])


@router.get("/time-summary")
def summary(
    ctx: Context, start_date: date | None = None, end_date: date | None = None
) -> dict[str, Decimal]:
    return service(ctx).summary(start_date, end_date)


def service(ctx: Context) -> TimeTrackingService:
    return TimeTrackingService(ctx.session, ctx.actor.id, ctx.actor.permissions)


@router.get("/time-entries")
def page(
    ctx: Context,
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    start_date: date | None = None,
    end_date: date | None = None,
) -> TimeEntryPage:
    return service(ctx).page(offset, limit, start_date, end_date)


@router.post("/time-entries", status_code=201)
def create(payload: TimeEntryWrite, ctx: Context) -> TimeEntryRead:
    return service(ctx).save(payload)


@router.put("/time-entries/{entry_id}")
def update(entry_id: UUID, payload: TimeEntryWrite, ctx: Context) -> TimeEntryRead:
    return service(ctx).save(payload, entry_id)


@router.get("/dashboard")
def dashboard(ctx: Context) -> list[DashboardStudy]:
    return service(ctx).dashboard()


@router.get("/time-week")
def week_read(week: date, ctx: Context) -> WeekRead:
    return WeeklyTimeService(ctx.session, ctx.actor).read(week)


@router.put("/time-week")
def week_save(week: date, payload: WeekWrite, ctx: Context) -> WeekRead:
    return WeeklyTimeService(ctx.session, ctx.actor).save(week, payload)
