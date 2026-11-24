"""HTTP routes for administration and reference data; delegate processing to services and preserve
response contracts.
"""

from uuid import UUID

from fastapi import APIRouter, Query

from app.core.context import Context
from app.modules.administration.schemas import (
    AuditPage,
    ReferencePage,
    ReferenceRead,
    ReferenceWrite,
)
from app.modules.administration.service import AuditService, ReferenceService

router = APIRouter(prefix="/api/v1", tags=["references"])


def reference_router(resource: str) -> APIRouter:
    routes = APIRouter()

    @routes.get(f"/{resource}", name=f"list_{resource}")
    def page(
        ctx: Context,
        offset: int = Query(default=0, ge=0),
        limit: int = Query(default=50, ge=1, le=200),
    ) -> ReferencePage:
        return ReferenceService(ctx.session, ctx.actor).page(resource, offset, limit)

    @routes.post(f"/{resource}", status_code=201, name=f"create_{resource}")
    def create(payload: ReferenceWrite, ctx: Context) -> ReferenceRead:
        return ReferenceService(ctx.session, ctx.actor).save(resource, payload)

    @routes.put(f"/{resource}/{{item_id}}", name=f"update_{resource}")
    def update(item_id: UUID, payload: ReferenceWrite, ctx: Context) -> ReferenceRead:
        return ReferenceService(ctx.session, ctx.actor).save(resource, payload, item_id)

    return routes


for resource in (
    "client-organizations",
    "document-types",
    "activity-categories",
    "sites",
    "sections",
    "skills",
    "vehicle-parks",
):
    router.include_router(reference_router(resource))


@router.get("/audit-logs", tags=["audit"])
def audit(
    ctx: Context,
    resource: str | None = Query(default=None, max_length=60),
    resource_id: UUID | None = None,
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
) -> AuditPage:
    return AuditService(ctx.session, ctx.actor).page(resource, resource_id, offset, limit)
