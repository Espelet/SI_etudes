from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any
from unittest.mock import Mock

import jwt
import pytest
from alembic.config import Config
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from alembic import command
from app.core.config import Settings
from app.db.session import build_engine
from app.main import create_app
from app.modules.users.bootstrap import bootstrap_administrator
from app.modules.users.schemas import UserWrite


@dataclass
class ApiFixture:
    client: TestClient
    private_key: rsa.RSAPrivateKey
    admin_id: str

    def token(self, subject: str = "central-test", **claims: Any) -> str:
        now = datetime.now(UTC)
        return jwt.encode(
            {
                "iss": "https://identity.test",
                "sub": subject,
                "aud": "si-etudes-api",
                "iat": now,
                "exp": now + timedelta(minutes=5),
                **claims,
            },
            self.private_key,
            algorithm="RS256",
            headers={"kid": "test-key"},
        )

    def headers(self, subject: str = "central-test") -> dict[str, str]:
        return {"Authorization": f"Bearer {self.token(subject)}"}

    def create(self, resource: str, data: dict[str, Any]) -> dict[str, Any]:
        response = self.client.post(f"/api/v1/{resource}", json=data, headers=self.headers())
        assert response.status_code == 201, response.text
        result: dict[str, Any] = response.json()
        return result


@pytest.fixture
def api(database_settings: Settings) -> Iterator[ApiFixture]:
    command.upgrade(Config("alembic.ini"), "head")
    engine = build_engine(database_settings)
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    settings = database_settings.model_copy(
        update={
            "oidc_issuer": "https://identity.test",
            "oidc_jwks_url": "https://identity.test/jwks",
            "role_testing_enabled": True,
        }
    )
    with engine.connect() as connection:
        transaction = connection.begin()
        factory = sessionmaker(
            bind=connection, expire_on_commit=False, join_transaction_mode="create_savepoint"
        )
        with factory() as session:
            administrator = bootstrap_administrator(
                session,
                settings.oidc_issuer,
                UserWrite(
                    subject="central-test",
                    display_name="Pilote test",
                    email="central@example.test",
                    role_code="PILOTE_CENTRAL",
                ),
            )
        app = create_app(settings)
        with TestClient(app) as client:
            app.state.sessions = factory
            app.state.verifier.keys = Mock(
                get_signing_key_from_jwt=Mock(return_value=Mock(key=key.public_key()))
            )
            yield ApiFixture(client, key, str(administrator.id))
        transaction.rollback()
    engine.dispose()
