"""HTTP routes for document reservations, versions and validation; delegate processing to services
and preserve response contracts.
"""

from typing import Literal
from uuid import UUID

from fastapi import APIRouter
from fastapi.responses import Response

from app.core.context import Context
from app.modules.documents.schemas import (
    DocumentRead,
    DraftWrite,
    NextVersionWrite,
    ReleaseWrite,
    ReserveWrite,
    WorkflowWrite,
)
from app.modules.documents.service import DocumentService

router = APIRouter(prefix="/api/v1", tags=["documents"])


@router.get("/studies/{study_id}/documents")
def documents(study_id: UUID, ctx: Context) -> list[DocumentRead]:
    return DocumentService(ctx.session, ctx.actor).page(study_id)


@router.post("/studies/{study_id}/documents", status_code=201)
def reserve(study_id: UUID, payload: ReserveWrite, ctx: Context) -> DocumentRead:
    return DocumentService(ctx.session, ctx.actor).reserve(study_id, payload)


@router.post("/documents/{document_id}/versions", status_code=201)
def version(document_id: UUID, payload: NextVersionWrite, ctx: Context) -> DocumentRead:
    return DocumentService(ctx.session, ctx.actor).version(document_id, payload)


@router.post("/documents/{document_id}/release")
def release(document_id: UUID, payload: ReleaseWrite, ctx: Context) -> DocumentRead:
    return DocumentService(ctx.session, ctx.actor).release(document_id, payload)


@router.post("/documents/{document_id}/versions/{version_id}/workflow")
def workflow(
    document_id: UUID, version_id: UUID, payload: WorkflowWrite, ctx: Context
) -> DocumentRead:
    return DocumentService(ctx.session, ctx.actor).workflow(document_id, version_id, payload)


@router.get("/documents/{document_id}/versions/{version_id}/export/{format}")
def export(
    document_id: UUID, version_id: UUID, format: Literal["pdf", "docx"], ctx: Context
) -> Response:
    data, filename = DocumentService(ctx.session, ctx.actor).export(document_id, version_id, format)
    media = (
        "application/pdf"
        if format == "pdf"
        else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    return Response(
        data,
        media_type=media,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.put("/documents/{document_id}/versions/{version_id}/draft")
def save_draft(
    document_id: UUID, version_id: UUID, payload: DraftWrite, ctx: Context
) -> DocumentRead:
    return DocumentService(ctx.session, ctx.actor).save_draft(document_id, version_id, payload)
