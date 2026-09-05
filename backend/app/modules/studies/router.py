from uuid import UUID

from fastapi import APIRouter, Query

from app.core.context import Context
from app.modules.studies.schemas import StudyPage, StudyRead, StudyReferenceRead, StudyWrite
from app.modules.studies.service import StudyService

router = APIRouter(prefix="/api/v1", tags=["studies"])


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


@router.get("/studies/{study_id}")
def get(study_id: UUID, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).get(study_id)


@router.post("/studies", status_code=201)
def create(payload: StudyWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).save(payload)


@router.put("/studies/{study_id}")
def update(study_id: UUID, payload: StudyWrite, ctx: Context) -> StudyRead:
    return StudyService(ctx.session, ctx.actor).save(payload, study_id)
