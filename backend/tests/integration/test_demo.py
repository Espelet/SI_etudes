from typing import cast

import pytest
from fastapi import FastAPI

from app.seed_demo import provision
from tests.integration.conftest import ApiFixture

pytestmark = pytest.mark.integration


def test_demo_is_repeatable_and_accessible_as_rp(api: ApiFixture) -> None:
    app = cast(FastAPI, api.client.app)
    with app.state.sessions() as session:
        settings = app.state.settings
        assert provision(session, settings, "central-test") == 5
        assert provision(session, settings, "central-test") == 0
    headers = {**api.headers(), "X-Test-Role": "RESPONSABLE_PROJET"}
    response = api.client.get("/api/v1/dashboard", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) == 5
    assert sum(s["requires_replanning"] for s in response.json()) == 2
    assert api.client.get("/api/v1/time-entries", headers=headers).json()["total"] == 4
