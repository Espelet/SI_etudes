"""Daily specialty budgets and monthly diagnostics, without persistence."""

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field

from app.modules.planning.reporting import ReportRead, day_capacity, workdays
from app.modules.planning.workforce import WorkforceRead
from app.modules.studies.distribution import skill_fraction


@dataclass
class CapacityCell:
    load: Decimal = Decimal(0)
    capacity: Decimal = Decimal(0)
    uncertain: set[UUID] = field(default_factory=set)
    references: set[str] = field(default_factory=set)


class CapacityMonth(BaseModel):
    site_id: UUID
    site: str
    skill_id: UUID | None
    speciality: str
    month: date
    load: Decimal = Decimal(0)
    capacity: Decimal = Decimal(0)
    excess_hours: Decimal = Decimal(0)
    uncertain_studies: int = 0
    study_references: list[str] = Field(default_factory=list)


def capacity_cells(
    report: ReportRead,
    people: list[WorkforceRead],
    start: date,
    end: date,
    skill_filter: UUID | tuple[UUID, ...] | None = None,
) -> dict[tuple[UUID, UUID | None, date], CapacityCell]:
    cells: dict[tuple[UUID, UUID | None, date], CapacityCell] = {}
    included = {p.user_id for p in report.people}
    days = workdays(start, end)
    for person in people:
        if person.id not in included or not person.active or person.site_id is None:
            continue
        for allocation in person.specialities:
            if skill_filter and allocation.skill_id not in (
                skill_filter if isinstance(skill_filter, tuple) else (skill_filter,)
            ):
                continue
            for day in days:
                cell = cells.setdefault((person.site_id, allocation.skill_id, day), CapacityCell())
                cell.capacity += day_capacity(person, day, allocation.skill_id)
    for study in report.studies:
        if study.site_id is None:
            continue
        if study.finished or study.projection_start is None or study.projection_end is None:
            continue
        schedule = workdays(study.projection_start, study.projection_end)
        if not schedule:
            continue
        required: list[UUID | None] = list(study.required_skill_ids) or [None]
        for skill in required:
            if skill_filter and skill not in (
                skill_filter if isinstance(skill_filter, tuple) else (skill_filter,)
            ):
                continue
            hours = max(Decimal(0), study.remaining_hours or Decimal(0)) * skill_fraction(
                study.skill_distribution, skill
            )
            uncertain = study.remaining_hours is None or (
                not study.skill_distribution and len(study.required_skill_ids) != 1
            )
            for index, day in enumerate(schedule):
                if day < start or day > end:
                    continue
                cell = cells.setdefault((study.site_id, skill, day), CapacityCell())
                # Four decimals preserve hours (2 decimals) × percentages (2 decimals).
                cell.load += (hours * (index + 1) / len(schedule)).quantize(Decimal(".0001")) - (
                    hours * index / len(schedule)
                ).quantize(Decimal(".0001"))
                cell.references.add(study.reference)
                if uncertain:
                    cell.uncertain.add(study.id)
    return cells


def monthly_diagnostics(
    cells: dict[tuple[UUID, UUID | None, date], CapacityCell],
    labels: dict[UUID, str],
) -> list[CapacityMonth]:
    rows: dict[tuple[UUID, UUID | None, date], CapacityMonth] = {}
    uncertain: dict[tuple[UUID, UUID | None, date], set[UUID]] = {}
    references: dict[tuple[UUID, UUID | None, date], set[str]] = {}
    for (site, skill, day), cell in cells.items():
        key = (site, skill, day.replace(day=1))
        row = rows.setdefault(
            key,
            CapacityMonth(
                site_id=site,
                site=labels.get(site, str(site)),
                skill_id=skill,
                speciality=labels.get(skill, str(skill)) if skill else "À qualifier",
                month=key[2],
            ),
        )
        row.load += cell.load
        row.capacity += cell.capacity
        uncertain.setdefault(key, set()).update(cell.uncertain)
        references.setdefault(key, set()).update(cell.references)
    for key, row in rows.items():
        row.excess_hours = max(Decimal(0), row.load - row.capacity)
        row.uncertain_studies = len(uncertain[key])
        row.study_references = sorted(references[key])
    return sorted(rows.values(), key=lambda r: (-r.excess_hours, r.month, r.site, r.speciality))
