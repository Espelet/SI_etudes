from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import Settings
from app.db.session import build_engine
from app.modules.health.repository import HealthRepository
from app.modules.health.router import router
from app.modules.health.service import HealthService


def create_app(settings: Settings | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        engine = build_engine(settings or Settings())
        app.state.health_service = HealthService(HealthRepository(engine))
        try:
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="SI Études SMITer", version="0.1.0", lifespan=lifespan)
    app.include_router(router)
    return app


app = create_app()
