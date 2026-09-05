import pytest
from alembic.config import Config
from sqlalchemy import inspect, text

from alembic import command
from app.core.config import Settings
from app.db.base import Base
from app.db.session import build_engine

pytestmark = pytest.mark.integration


def test_migration_roundtrip(database_settings: Settings) -> None:
    config = Config("alembic.ini")
    engine = build_engine(database_settings)
    try:
        command.upgrade(config, "head")
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "0005"
            assert set(inspect(connection).get_table_names()) == set(Base.metadata.tables) | {
                "alembic_version"
            }
            assert connection.scalar(text("SELECT count(*) FROM roles")) == 6
            assert "vehicle_park_priorities" not in inspect(connection).get_table_names()
        command.downgrade(config, "0002")
        with engine.connect() as connection:
            assert "studies" not in inspect(connection).get_table_names()
        command.downgrade(config, "0001")
        with engine.connect() as connection:
            assert inspect(connection).get_table_names() == ["alembic_version"]
        command.downgrade(config, "base")
        command.upgrade(config, "head")
        command.check(config)
        with engine.connect() as connection:
            assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "0005"
            assert connection.scalar(text("SELECT count(*) FROM role_permissions")) == 25
            assert connection.scalar(text("SELECT count(*) FROM study_priorities")) == 3
    finally:
        engine.dispose()
