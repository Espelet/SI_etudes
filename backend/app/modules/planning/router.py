from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends

from app.core.context import Context
from app.modules.planning.assignment import AssignmentDecision, AssignmentService, Recommendations
from app.modules.planning.reporting import ReportingService, ReportRead, StudyFilters
from app.modules.planning.schemas import CapacityWrite, PeriodRead, PeriodWrite, PlanningRead
from app.modules.planning.service import PlanningService
from app.modules.planning.workforce import (
    MonthRead,
    MonthWrite,
    WorkforceRead,
    WorkforceService,
    WorkforceWrite,
)
from app.modules.studies.schemas import StudyRead

router = APIRouter(prefix="/api/v1/planning", tags=["planning"])


@router.get("/assignment-studies")
def assignment_studies(ctx: Context) -> list[StudyRead]:
    return AssignmentService(ctx.session, ctx.actor).studies_list()


@router.get("/assignment/{study_id}")
def recommendations(study_id: UUID, ctx: Context) -> Recommendations:
    return AssignmentService(ctx.session, ctx.actor).recommend(study_id)


@router.post("/assignment/{study_id}")
def assignment(study_id: UUID, payload: AssignmentDecision, ctx: Context) -> StudyRead:
    return AssignmentService(ctx.session, ctx.actor).assign(study_id, payload)


@router.get("/overview")
def overview(
    ctx: Context,
    start_date: date,
    end_date: date,
    filters: Annotated[StudyFilters, Depends()],
) -> ReportRead:
    return ReportingService(ctx.session, ctx.actor).report(filters, start_date, end_date)


@router.get("/load-plan")
def load_plan(
    ctx: Context,
    filters: Annotated[StudyFilters, Depends()],
) -> ReportRead:
    return ReportingService(ctx.session, ctx.actor).report(filters)


@router.get("/team")
def team(ctx: Context) -> list[WorkforceRead]:
    return WorkforceService(ctx.session, ctx.actor).page()


@router.put("/team/{user_id}")
def update_team(user_id: UUID, payload: WorkforceWrite, ctx: Context) -> WorkforceRead:
    return WorkforceService(ctx.session, ctx.actor).save(user_id, payload)


@router.put("/team/{user_id}/months/{month}")
def update_month(user_id: UUID, month: date, payload: MonthWrite, ctx: Context) -> MonthRead:
    return WorkforceService(ctx.session, ctx.actor).save_month(user_id, month, payload)


@router.get("/periods")
def periods(ctx: Context) -> list[PeriodRead]:
    return PlanningService(ctx.session, ctx.actor).periods()


@router.post("/periods", status_code=201)
def create(payload: PeriodWrite, ctx: Context) -> PeriodRead:
    return PlanningService(ctx.session, ctx.actor).create_period(payload)


@router.put("/periods/{period_id}/capacities/{user_id}")
def capacity(period_id: UUID, user_id: UUID, payload: CapacityWrite, ctx: Context) -> CapacityWrite:
    return PlanningService(ctx.session, ctx.actor).save_capacity(period_id, user_id, payload)


@router.get("/periods/{period_id}/load")
def load(
    period_id: UUID,
    ctx: Context,
    section: UUID | None = None,
    park: UUID | None = None,
    priority: UUID | None = None,
    skill: UUID | None = None,
    kind: Literal["rac", "innovation", "standard"] | None = None,
) -> PlanningRead:
    return PlanningService(ctx.session, ctx.actor).load(
        period_id, section, park, priority, skill, kind
    )
