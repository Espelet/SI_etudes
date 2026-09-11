from uuid import uuid4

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
            assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "0027"
            assert set(inspect(connection).get_table_names()) == set(Base.metadata.tables) | {
                "alembic_version"
            }
            assert connection.scalar(text("SELECT count(*) FROM roles")) == 6
            assert "vehicle_park_priorities" not in inspect(connection).get_table_names()
        command.downgrade(config, "0009")
        legacy_ids = [uuid4(), uuid4()]
        with engine.begin() as connection:
            for user_id, role in zip(legacy_ids, ("CHEF_BE", "CHEF_SECTION"), strict=True):
                connection.execute(
                    text(
                        "INSERT INTO users (id, issuer, subject, display_name, email, is_active) "
                        "VALUES (:id, 'test', :subject, 'Migration test', "
                        "'migration@example.test', true)"
                    ),
                    {"id": user_id, "subject": str(user_id)},
                )
                connection.execute(
                    text("INSERT INTO user_profiles (user_id, role_code) VALUES (:id, :role)"),
                    {"id": user_id, "role": role},
                )
        command.upgrade(config, "head")
        with engine.connect() as connection:
            for user_id in legacy_ids:
                assert (
                    connection.scalar(
                        text("SELECT role_code FROM user_profiles WHERE user_id = :id"),
                        {"id": user_id},
                    )
                    == "PILOTE_LOCAL"
                )
                assert (
                    connection.scalar(
                        text(
                            "SELECT count(*) FROM audit_logs "
                            "WHERE resource_id = :id AND action = 'role_merged'"
                        ),
                        {"id": user_id},
                    )
                    == 1
                )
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
            assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "0027"
            assert connection.scalar(text("SELECT count(*) FROM role_permissions")) == 54
            assert connection.scalar(text("SELECT count(*) FROM study_priorities")) == 3
    finally:
        engine.dispose()


def test_admin_migration_audits_existing_user_in_both_directions(
    database_settings: Settings,
) -> None:
    config = Config("alembic.ini")
    engine = build_engine(database_settings)
    user_id = uuid4()
    try:
        command.upgrade(config, "head")
        command.downgrade(config, "0015")
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO users (id,issuer,subject,display_name,email,is_active) "
                    "VALUES (:id,'test',:subject,'Migration admin','migration@example.test',true)"
                ),
                {"id": user_id, "subject": str(user_id)},
            )
            connection.execute(
                text("INSERT INTO user_profiles (user_id,role_code) VALUES (:id,'PILOTE_CENTRAL')"),
                {"id": user_id},
            )
        command.upgrade(config, "0016")
        with engine.connect() as connection:
            assert (
                connection.scalar(
                    text("SELECT role_code FROM user_profiles WHERE user_id=:id"), {"id": user_id}
                )
                == "ADMIN"
            )
            assert (
                connection.scalar(
                    text(
                        "SELECT count(id) FROM audit_logs WHERE resource_id=:id "
                        "AND action='role_separated'"
                    ),
                    {"id": user_id},
                )
                == 1
            )
        command.downgrade(config, "0015")
        with engine.connect() as connection:
            assert (
                connection.scalar(
                    text("SELECT role_code FROM user_profiles WHERE user_id=:id"), {"id": user_id}
                )
                == "PILOTE_CENTRAL"
            )
            assert (
                connection.scalar(
                    text(
                        "SELECT count(id) FROM audit_logs WHERE resource_id=:id "
                        "AND action='role_merged'"
                    ),
                    {"id": user_id},
                )
                == 1
            )
        command.upgrade(config, "head")
    finally:
        with engine.begin() as connection:
            connection.execute(
                text("DELETE FROM audit_logs WHERE resource_id=:id"), {"id": user_id}
            )
            connection.execute(text("DELETE FROM user_profiles WHERE user_id=:id"), {"id": user_id})
            connection.execute(text("DELETE FROM users WHERE id=:id"), {"id": user_id})
        engine.dispose()
