"""Build the synchronous PostgreSQL engine with bounded connection and statement waits."""

from sqlalchemy import Engine, create_engine

from app.core.config import Settings


def build_engine(settings: Settings) -> Engine:
    return create_engine(
        settings.database_url,
        pool_pre_ping=True,
        pool_timeout=settings.database_connect_timeout,
        connect_args={
            "connect_timeout": settings.database_connect_timeout,
            "options": "-c statement_timeout=3000",
        },
    )
