"""Configure Alembic from application settings and load the complete ORM metadata registry."""

from sqlalchemy import create_engine, pool

import app.db.models  # noqa: F401
from alembic import context
from app.core.config import Settings
from app.db.base import Base

settings = Settings()
if context.is_offline_mode():
    context.configure(
        url=settings.database_url,
        target_metadata=Base.metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = create_engine(settings.database_url, poolclass=pool.NullPool)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()
