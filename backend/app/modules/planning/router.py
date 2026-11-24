"""HTTP routes for capacity, workload and reporting; delegate processing to services and preserve
response contracts.
"""

from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends

from app.core.context import Context
from app.modules.planning.assignment import (
    AssignmentDecision,
    AssignmentParameters,
    AssignmentService,
    Recommendations,
)
from app.modules.planning.central import CentralReport, CentralService
from app.modules.planning.reporting import ReportingService, ReportRead, StudyFilters
from app.modules.planning.review import ReviewRead, ReviewService, ReviewWrite
from app.modules.planning.schemas import CapacityWrite, PeriodRead, PeriodWrite, PlanningRead
from app.modules.planning.service import PlanningService
from app.modules.planning.site_assignment import SiteAssignmentService, SiteComparison, SiteDemand
from app.modules.planning.workforce import (
    MonthRead,
    MonthWrite,
    WorkforceRead,
    WorkforceService,
    WorkforceWrite,
)
from app.modules.studies.nature import StudyNature
from app.modules.studies.options import StudyOptions, creation_options
from app.modules.studies.schemas import StudyRead

router = APIRouter(prefix="/api/v1/planning", tags=["planning"])


@router.get("/weekly-reviews")
def weekly_reviews(week: date, ctx: Context) -> list[ReviewRead]:
    return ReviewService(ctx.session, ctx.actor).page(week)


@router.post("/weekly-reviews/{user_id}/{week}")
def confirm_review(user_id: UUID, week: date, payload: ReviewWrite, ctx: Context) -> ReviewRead:
    return ReviewService(ctx.session, ctx.actor).confirm(user_id, week, payload)


@router.get("/filter-options")
def filter_options(ctx: Context) -> StudyOptions:
    return creation_options(ctx.session, ctx.actor, include_inactive=True)


@router.post("/assignment-preview")
def preview(payload: AssignmentParameters, ctx: Context) -> Recommendations:
    return AssignmentService(ctx.session, ctx.actor).simulate(payload)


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
    ctx.actor.require("workforce.manage")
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
    nature: StudyNature | None = None,
) -> PlanningRead:
    return PlanningService(ctx.session, ctx.actor).load(
        period_id, section, park, priority, skill, nature
    )


@router.get("/central/overview")
def central_overview(
    ctx: Context, start_date: date, end_date: date, filters: Annotated[StudyFilters, Depends()]
) -> CentralReport:
    return CentralService(ctx.session, ctx.actor).report(filters, start_date, end_date)


@router.get("/central/load-plan")
def central_load_plan(ctx: Context, filters: Annotated[StudyFilters, Depends()]) -> CentralReport:
    return CentralService(ctx.session, ctx.actor).report(filters)


@router.post("/central/site-preview")
def site_preview(payload: SiteDemand, ctx: Context) -> SiteComparison:
    return SiteAssignmentService(ctx.session, ctx.actor).preview(payload)
