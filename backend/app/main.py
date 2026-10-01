"""Assemble FastAPI routers, request error translation and application-owned database resources."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import sessionmaker

from app.core.auth_router import router as auth_router
from app.core.config import Settings
from app.core.errors import DomainError
from app.core.security import TokenVerifier
from app.db.session import build_engine
from app.modules.administration.router import router as administration_router
from app.modules.clients.router import router as clients_router
from app.modules.clients.transverse_router import router as transverse_router
from app.modules.documents.router import router as documents_router
from app.modules.exports.router import router as exports_router
from app.modules.health.repository import HealthRepository
from app.modules.health.router import router
from app.modules.health.service import HealthService
from app.modules.planning.router import router as planning_router
from app.modules.studies.router import router as studies_router
from app.modules.time_tracking.router import router as time_tracking_router
from app.modules.users.router import router as users_router


def create_app(settings: Settings | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        config = settings or Settings()
        engine = build_engine(config)
        app.state.settings = config
        app.state.sessions = sessionmaker(engine, expire_on_commit=False)
        app.state.verifier = TokenVerifier(config)
        app.state.health_service = HealthService(HealthRepository(engine))
        try:
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="SI Études", version="0.1.0", lifespan=lifespan)

    @app.exception_handler(DomainError)
    async def domain_error(request: Request, error: DomainError) -> JSONResponse:
        headers = {"WWW-Authenticate": "Bearer"} if error.status == 401 else None
        return JSONResponse(
            status_code=error.status, content={"detail": error.message}, headers=headers
        )

    app.include_router(router)
    app.include_router(auth_router)
    app.include_router(clients_router)
    app.include_router(transverse_router)
    app.include_router(users_router)
    app.include_router(administration_router)
    app.include_router(studies_router)
    app.include_router(documents_router)
    app.include_router(planning_router)
    app.include_router(exports_router)
    app.include_router(time_tracking_router)
    return app


app = create_app()
