from datetime import date, timedelta

import pytest

from tests.integration.conftest import ApiFixture
from tests.integration.test_studies import create_study_context, payload

pytestmark = pytest.mark.integration


def test_local_distribution_scope_and_live_remaining(api: ApiFixture) -> None:
    ctx = create_study_context(api)
    second = api.create("skills", {"code": "ELEC_DISTRIB", "label": "Électronique"})
    skills = [ctx["skill"]["id"], second["id"]]
    rp = api.create(
        "users",
        {
            "subject": "rp-distribution",
            "display_name": "RP distribution",
            "email": "rp-distribution@example.test",
            "role_code": "RESPONSABLE_PROJET",
            "site_id": ctx["site"]["id"],
            "section_id": ctx["section"]["id"],
            "skill_ids": skills,
        },
    )
    other = api.create(
        "sections",
        {
            "code": "OTHER_DISTRIB",
            "label": "Autre section",
            "site_id": ctx["site"]["id"],
        },
    )
    for subject, role, section in [
        ("local-distribution", "PILOTE_LOCAL", ctx["section"]["id"]),
        ("chef-distribution", "CHEF_SECTION", ctx["section"]["id"]),
        ("chef-other-distribution", "CHEF_SECTION", other["id"]),
        ("central-distribution", "PILOTE_CENTRAL", ctx["section"]["id"]),
    ]:
        api.create(
            "users",
            {
                "subject": subject,
                "display_name": subject,
                "email": f"{subject}@example.test",
                "role_code": role,
                "site_id": ctx["site"]["id"],
                "section_id": section,
                "skill_ids": skills,
            },
        )
    created = api.client.post(
        "/api/v1/studies",
        headers=api.headers(),
        json=payload(
            ctx,
            responsible_id=rp["id"],
            planned_hours="50",
            start_date=str(date.today()),
            requested_end_date=str(date.today() + timedelta(days=30)),
        ),
    )
    assert created.status_code == 201, created.text
    study_id = created.json()["id"]
    route = f"/api/v1/studies/{study_id}/distribution"
    body = {
        "shares": [
            {"skill_id": skills[0], "percentage": "80"},
            {"skill_id": skills[1], "percentage": "20"},
        ]
    }
    for subject in ("rp-distribution", "chef-other-distribution", "central-distribution"):
        assert api.client.put(route, headers=api.headers(subject), json=body).status_code == 403
    invalid = {
        "shares": [
            {"skill_id": skills[0], "percentage": "80"},
            {"skill_id": skills[1], "percentage": "30"},
        ]
    }
    assert (
        api.client.put(route, headers=api.headers("local-distribution"), json=invalid).status_code
        == 422
    )
    for subject in ("chef-distribution", "local-distribution"):
        result = api.client.put(route, headers=api.headers(subject), json=body)
        assert result.status_code == 200, result.text
        assert sorted(result.json()["skill_distribution"], key=lambda r: r["skill_id"]) == sorted(
            body["shares"], key=lambda r: r["skill_id"]
        )
        assert set(result.json()["required_skill_ids"]) == set(skills)
    point = api.client.post(
        "/api/v1/time-entries",
        headers=api.headers("rp-distribution"),
        json={"study_id": study_id, "entry_date": str(date.today()), "hours": "5"},
    )
    assert point.status_code == 201, point.text
    report = api.client.get(
        f"/api/v1/planning/central/load-plan?skill={skills[0]}", headers=api.headers()
    )
    assert report.status_code == 200, report.text
    assert float(report.json()["studies"][0]["projected_hours"]) == 36
