"""Reschedule the working dataset against real monthly specialty budgets."""

import argparse
import json
from calendar import monthrange
from datetime import UTC, date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401
from app.core.config import Settings
from app.core.security import Actor
from app.db.session import build_engine
from app.modules.administration.repository import AuditRepository
from app.modules.planning.capacity_analysis import capacity_cells, monthly_diagnostics
from app.modules.planning.reporting import ReportingService, StudyFilters, workdays
from app.modules.planning.workforce import WorkforceService
from app.modules.studies.models import Study, StudyRequiredSkill
from app.modules.users.models import UserProfile
from app.modules.users.repository import UserRepository


def month_at(start: date, offset: int) -> date:
    index = start.year * 12 + start.month - 1 + offset
    return date(index // 12, index % 12 + 1, 1)


def run(apply: bool) -> dict[str, object]:
    engine = build_engine(Settings())
    with Session(engine) as session:
        UserRepository(session).lock_writes()
        admin = session.scalar(select(UserProfile.user_id).where(UserProfile.role_code == "ADMIN"))
        if admin is None:
            raise RuntimeError("Administrateur absent")
        actor = Actor(
            admin,
            frozenset(
                {
                    "studies.manage",
                    "studies.read.assigned",
                    "steering.central",
                    "workforce.manage",
                    "planning.manage",
                }
            ),
            "ADMIN",
            "ADMIN",
        )
        reporting = ReportingService(session, actor)
        report = reporting.report(StudyFilters())
        people = WorkforceService(session, actor).page()
        qualified = []
        for row in report.studies:
            if row.finished or row.required_skill_ids or not row.reference.startswith("DEMO-"):
                continue
            skills: dict[UUID, Decimal] = {}
            for person in people:
                if person.active and person.site_id == row.site_id:
                    for allocation in person.specialities:
                        skills[allocation.skill_id] = (
                            skills.get(allocation.skill_id, Decimal(0))
                            + person.daily_hours * allocation.percentage / 100
                        )
            selected = sorted(
                (k for k, v in skills.items() if v > 0), key=lambda k: (-skills[k], str(k))
            )[:2]
            if not selected:
                raise RuntimeError(f"{row.reference}: aucune capacité sur le site")
            for skill in selected:
                session.add(
                    StudyRequiredSkill(
                        study_id=row.id,
                        skill_id=skill,
                        percentage=Decimal(100) if len(selected) == 1 else Decimal(50),
                    )
                )
            AuditRepository(session).add(
                admin,
                "working_dataset_qualified",
                "studies",
                row.id,
                {"skills": []},
                {"skills": [str(k) for k in selected]},
            )
            qualified.append(row.reference)
        session.flush()
        report = reporting.report(StudyFilters())
        today = date.today()
        horizon = month_at(today, 120)
        empty = report.model_copy(update={"studies": []})
        capacity = monthly_diagnostics(capacity_cells(empty, people, today, horizon), {})
        budgets = {(r.site_id, r.skill_id, r.month): r.capacity for r in capacity}
        used: dict[tuple[UUID, UUID | None, date], Decimal] = {}
        changes = []
        active = sorted(
            (s for s in report.studies if not s.finished and (s.remaining_hours or 0) > 0),
            key=lambda s: (
                s.park_priority,
                -(s.priority_rank or 0),
                s.planned_end_date or s.requested_end_date,
                s.reference,
            ),
        )
        unclassified = [s.reference for s in active if not s.required_skill_ids]
        for row in active:
            if row.site_id is None:
                continue
            if not row.required_skill_ids:
                continue
            if (
                not row.skill_distribution
                or sum(s.percentage for s in row.skill_distribution) != 100
            ):
                raise RuntimeError(f"{row.reference}: ventilation incomplète")
            found = False
            # Find the earliest month, then the shortest fitting whole-month window.
            for offset in range(120):
                start = max(today, row.start_date, month_at(today, offset))
                if start >= month_at(today, offset + 1):
                    continue
                for duration in range(1, min(25, 121 - offset)):
                    end_month = month_at(today, offset + duration - 1)
                    end = end_month.replace(day=monthrange(end_month.year, end_month.month)[1])
                    days = workdays(start, end)
                    if not days:
                        continue
                    amounts: dict[tuple[UUID, UUID | None, date], Decimal] = {}
                    for share in row.skill_distribution:
                        total = (
                            max(Decimal(0), row.remaining_hours or Decimal(0))
                            * share.percentage
                            / 100
                        )
                        boundaries: dict[date, tuple[int, int]] = {}
                        for i, day in enumerate(days):
                            month = day.replace(day=1)
                            boundaries[month] = (boundaries.get(month, (i, i))[0], i + 1)
                        for month, (first, last) in boundaries.items():
                            key = (row.site_id, share.skill_id, month)
                            amounts[key] = (total * last / len(days)).quantize(Decimal(".0001")) - (
                                total * first / len(days)
                            ).quantize(Decimal(".0001"))
                    if any(
                        used.get(k, Decimal(0)) + v > budgets.get(k, Decimal(0))
                        for k, v in amounts.items()
                    ):
                        continue
                    for k, v in amounts.items():
                        used[k] = used.get(k, Decimal(0)) + v
                    study = session.get(Study, row.id)
                    assert study is not None
                    before: dict[str, object] = {
                        "start_date": str(study.start_date),
                        "planned_end_date": str(study.planned_end_date),
                        "requested_end_date": str(study.requested_end_date),
                    }
                    study.start_date, study.planned_end_date = start, end
                    # Keep the requested window valid without changing its end unnecessarily.
                    study.requested_end_date = max(study.requested_end_date, start)
                    after: dict[str, object] = {
                        "start_date": str(start),
                        "planned_end_date": str(end),
                        "requested_end_date": str(study.requested_end_date),
                    }
                    if before != after:
                        study.updated_at = datetime.now(UTC)
                        AuditRepository(session).add(
                            admin, "working_dataset_rescheduled", "studies", study.id, before, after
                        )
                        changes.append(row.reference)
                    found = True
                    break
                if found:
                    break
            if not found:
                raise RuntimeError(f"{row.reference}: pas de capacité suffisante sur dix ans")
        session.flush()
        checked = reporting.report(StudyFilters())
        rows = monthly_diagnostics(
            capacity_cells(checked, people, checked.start_date, checked.end_date), {}
        )
        excess = [r for r in rows if r.skill_id is not None and r.excess_hours > 0]
        if excess:
            raise RuntimeError(f"{len(excess)} dépassements subsistent")
        result = {
            "qualified": qualified,
            "unclassified": unclassified,
            "apply": apply,
            "rescheduled": len(changes),
            "active_studies": len(active),
            "monthly_specialty_cells": len(rows),
            "excess_cells": len(excess),
            "end": str(checked.end_date),
            "remaining_hours": str(
                sum((s.remaining_hours or Decimal(0) for s in active), Decimal(0))
            ),
        }
        if apply:
            session.commit()
        else:
            session.rollback()
        return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    print(json.dumps(run(parser.parse_args().apply), ensure_ascii=False))
