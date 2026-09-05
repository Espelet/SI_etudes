"""Idempotent provisioning for the isolated browser test database only."""

import os

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.db.session import build_engine
from app.modules.users.bootstrap import bootstrap_administrator
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import UserWrite


def main() -> None:
    settings = Settings()
    if os.environ.get("TEST_IDENTITY_ENABLED") != "1" or not settings.postgres_db.endswith("_test"):
        raise RuntimeError("E2E bootstrap is restricted to explicit test environments")
    engine = build_engine(settings)
    try:
        with Session(engine, expire_on_commit=False) as session:
            users = UserRepository(session)
            existing = users.by_identity(settings.oidc_issuer, "central-test")
            if existing is None:
                bootstrap_administrator(
                    session,
                    settings.oidc_issuer,
                    UserWrite(
                        subject="central-test",
                        display_name="Pilote recette",
                        email="central@example.test",
                        role_code="PILOTE_CENTRAL",
                    ),
                )
            elif not existing.is_active or "users.manage" not in users.permissions(
                users.profile(existing.id).role_code
            ):
                raise RuntimeError("The test administrator must already be active and authorized")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
