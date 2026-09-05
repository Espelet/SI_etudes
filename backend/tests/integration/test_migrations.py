import pytest
from alembic.config import Config
from sqlalchemy import inspect, text

from alembic import command
from app.core.config import Settings
from app.db.session import build_engine

pytestmark = pytest.mark.integration


def test_migration_roundtrip(database_settings: Settings) -> None:
    config = Config("alembic.ini")
    engine = build_engine(database_settings)
    try:
        command.upgrade(config, "head")
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "0001"
            assert inspect(connection).get_table_names() == ["alembic_version"]
        command.downgrade(config, "base")
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT count(*) FROM alembic_version")) == 0
        command.upgrade(config, "head")
        command.check(config)
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "0001"
    finally:
        engine.dispose()
