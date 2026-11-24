"""HTTP routes for studies, assignments and planning; delegate processing to services and preserve
response contracts.
"""

from uuid import UUID

from fastapi import APIRouter, Query

from app.core.context import Context
from app.modules.studies.distribution import StudyDistributionWrite
from app.modules.studies.options import StudyOptions, creation_options
from app.modules.studies.schemas import (
    StudyAssignmentWrite,
    StudyLifecycleWrite,
    StudyNatureWrite,
    StudyPage,
    StudyPlanningWrite,
    StudyRead,
    StudyReferenceRead,
    StudyWrite,
)
from app.modules.studies.service import StudyService
from app.modules.studies.workflow import WorkflowWrite

router = APIRouter(prefix="/api/v1", tags=["studies"])


@router.put("/studies/{study_id}/lifecycle")
def transition(study_id: UUID, payload: StudyLifecycleWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).transition(study_id, payload)


@router.put("/studies/{study_id}/assignment")
def assign(study_id: UUID, payload: StudyAssignmentWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).assign(study_id, payload)


@router.put("/studies/{study_id}/planning")
def plan(study_id: UUID, payload: StudyPlanningWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).plan(study_id, payload)


@router.get("/study-statuses")
def statuses(ctx: Context) -> list[StudyReferenceRead]:
    return StudyService(ctx.session, ctx.actor).reference_list("statuses")


@router.get("/study-priorities")
def priorities(ctx: Context) -> list[StudyReferenceRead]:
    return StudyService(ctx.session, ctx.actor).reference_list("priorities")


@router.get("/studies")
def page(
    ctx: Context,
    q: str = Query(default="", max_length=240),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
) -> StudyPage:
    return StudyService(ctx.session, ctx.actor).page(q, offset, limit)


@router.get("/studies/creation-options")
def options(ctx: Context) -> StudyOptions:
    return creation_options(ctx.session, ctx.actor)


@router.get("/studies/{study_id}")
def get(study_id: UUID, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).get(study_id)


@router.post("/studies", status_code=201)
def create(payload: StudyWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).save(payload)


@router.put("/studies/{study_id}")
def update(study_id: UUID, payload: StudyWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).save(payload, study_id)


@router.patch("/studies/{study_id}/nature")
def classify(study_id: UUID, payload: StudyNatureWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).classify(study_id, payload.nature)


@router.put("/studies/{study_id}/distribution")
def distribute(study_id: UUID, payload: StudyDistributionWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).distribute(study_id, payload)


@router.get("/studies/{study_id}/workflow")
def workflow(study_id: UUID, ctx: Context) -> dict[str, object]:
    from app.modules.studies.workflow import WorkflowService

    return WorkflowService(ctx.session, ctx.actor).read(study_id)


@router.put("/studies/{study_id}/workflow")
def workflow_action(study_id: UUID, payload: WorkflowWrite, ctx: Context) -> dict[str, object]:
    from app.modules.studies.workflow import WorkflowService

    return WorkflowService(ctx.session, ctx.actor).act(study_id, payload)
