"""Vérifie le périmètre et le coût SQL de la synthèse, sur une base éphémère."""

from datetime import date, timedelta
from decimal import Decimal
from typing import Any, cast
from uuid import UUID

import pytest
from fastapi import FastAPI
from sqlalchemy import event

from app.modules.time_tracking.models import ActivityCategory, TimeEntry
from app.modules.time_tracking.service import TimeTrackingService
from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_summary_preserves_labels_dates_scope_and_query_budget(api: ApiFixture) -> None:
    context = create_study_context(api)
    study = api.create("studies", payload(context))
    day = date.today()
    app = cast(FastAPI, api.client.app)
    user_id = UUID(context["responsible"]["id"])
    with app.state.sessions() as session:
        # Homonymous categories must still merge, including the reserved display label.
        categories = [
            ActivityCategory(code=f"SUMMARY_{i}", label=label, is_active=i != 1)
            for i, label in enumerate(["Assistance", "Assistance", "Études"])
        ]
        session.add_all(categories)
        session.flush()
        for category in categories:
            session.add(
                TimeEntry(
                    user_id=user_id, entry_date=day, category_id=category.id, hours=Decimal("1.25")
                )
            )
        session.add_all(
            [
                TimeEntry(
                    user_id=user_id, entry_date=day, study_id=UUID(study["id"]), hours=Decimal("2")
                ),
                TimeEntry(
                    user_id=user_id,
                    entry_date=day - timedelta(days=1),
                    category_id=categories[0].id,
                    hours=Decimal("1"),
                ),
                TimeEntry(
                    user_id=UUID(api.admin_id),
                    entry_date=day,
                    category_id=categories[0].id,
                    hours=Decimal("7"),
                ),
            ]
        )
        session.commit()
    statements: list[str] = []

    def count_sql(*args: Any) -> None:
        if args[2].lstrip().upper().startswith("SELECT"):
            statements.append(args[2])

    with app.state.sessions() as session:
        connection = session.connection()
        event.listen(connection, "before_cursor_execute", count_sql)
        try:
            result = TimeTrackingService(
                session, user_id, frozenset({"time_entries.manage"})
            ).summary(day, day)
        finally:
            event.remove(connection, "before_cursor_execute", count_sql)
    assert result == {"Assistance": Decimal("2.50"), "Études": Decimal("3.25")}
    print(f"SUMMARY_SELECT_COUNT={len(statements)}")
    assert len(statements) == 2  # Profile scope, then one aggregate query.
    headers = api.headers("rp-studies")
    response = api.client.get(
        f"/api/v1/time-summary?start_date={day}&end_date={day}", headers=headers
    )
    assert response.status_code == 200
    assert response.json() == {"Assistance": "2.50", "Études": "3.25"}
    assert (
        api.client.get("/api/v1/time-summary?start_date=2099-01-01", headers=headers).json() == {}
    )
    assert (
        api.client.get(
            f"/api/v1/time-summary?start_date={day}&end_date={day - timedelta(days=1)}",
            headers=headers,
        ).status_code
        == 422
    )
    assert api.client.get("/api/v1/time-summary", headers=api.headers()).status_code == 403


def test_summary_excludes_studies_outside_chiefs_section(api: ApiFixture) -> None:
    context = create_study_context(api)
    section = api.create(
        "sections",
        {"code": "SUMMARY_OTHER", "label": "Autre section", "site_id": context["site"]["id"]},
    )
    inside = api.create("studies", payload(context))
    outside = api.create("studies", payload(context, section_id=section["id"], responsible_id=None))
    chief = api.create(
        "users",
        {
            "subject": "summary-chief",
            "display_name": "Chef fictif",
            "email": "chief@example.test",
            "role_code": "CHEF_SECTION",
            "site_id": context["site"]["id"],
            "section_id": context["section"]["id"],
            "skill_ids": [],
        },
    )
    app = cast(FastAPI, api.client.app)
    with app.state.sessions() as session:
        category = ActivityCategory(code="SUMMARY_OUTSIDE", label="Hors étude")
        session.add(category)
        session.flush()
        for study in (inside, outside):
            session.add(
                TimeEntry(
                    user_id=UUID(chief["id"]),
                    entry_date=date.today(),
                    study_id=UUID(study["id"]),
                    hours=Decimal("1"),
                )
            )
        session.add(
            TimeEntry(
                user_id=UUID(chief["id"]),
                entry_date=date.today(),
                category_id=category.id,
                hours=Decimal("2"),
            )
        )
        session.commit()
    response = api.client.get("/api/v1/time-summary", headers=api.headers("summary-chief"))
    assert response.status_code == 200
    assert response.json() == {"Études": "1.00", "Hors étude": "2.00"}
