"""Live portfolio consultation and the forward workload projection."""

import json
from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.planning.repository import PlanningRepository
from app.modules.planning.schemas import ParkLoad
from app.modules.planning.service import PlanningService
from app.modules.planning.workforce import WorkforceRead, WorkforceService
from app.modules.studies.distribution import skill_fraction
from app.modules.studies.nature import StudyNature
from app.modules.studies.repository import StudyRepository
from app.modules.studies.schemas import StudyRead
from app.modules.studies.service import study_read


def validate_selection(value: str) -> str:
    if not value:
        return value
    data = json.loads(value)
    allowed = {
        "site",
        "section",
        "responsible",
        "park",
        "priority",
        "status",
        "skill",
        "nature",
        "park_priority",
    }
    if not isinstance(data, dict) or set(data) - allowed:
        raise ValueError("Critères multiples invalides")
    for key, items in data.items():
        if (
            not isinstance(items, list)
            or len(items) > 200
            or any(not isinstance(i, str) for i in items)
        ):
            raise ValueError("Sélection invalide")
        for item in items:
            if key == "nature":
                StudyNature(item)
            elif key == "park_priority":
                if item not in {f"P{i}" for i in range(7)}:
                    raise ValueError("Priorité de parc invalide")
            else:
                UUID(item)
    return value


class StudyFilters(BaseModel):
    model_config = ConfigDict(extra="forbid")
    selection: Annotated[str, AfterValidator(validate_selection)] = Field(
        default="", max_length=20000
    )

    def choices(self, key: str) -> list[str]:
        data: dict[str, list[str]] = json.loads(self.selection) if self.selection else {}
        return data.get(key, [])

    def includes(self, key: str, value: object) -> bool:
        choices = self.choices(key)
        return not choices or str(value) in choices

    @property
    def selected_skills(self) -> UUID | tuple[UUID, ...] | None:
        choices = self.choices("skill")
        return tuple(UUID(value) for value in choices) if choices else self.skill

    portfolio: bool = False
    finished: bool | None = None
    section: UUID | None = None
    site: UUID | None = None
    responsible: UUID | None = None
    park: UUID | None = None
    priority: UUID | None = None
    status: UUID | None = None
    skill: UUID | None = None
    park_priority: str | None = None
    nature: StudyNature | None = None
    q: str = Field(default="", max_length=240)
    client: str = Field(default="", max_length=160)
    beneficiary: str = Field(default="", max_length=160)
    prescriber: str = Field(default="", max_length=160)
    technical_contact: str = Field(default="", max_length=160)
    budget_code: str = Field(default="", max_length=80)
    reference: str = Field(default="", max_length=60)
    title: str = Field(default="", max_length=240)
    planned_min: Decimal | None = None
    planned_max: Decimal | None = None
    consumed_min: Decimal | None = None
    consumed_max: Decimal | None = None
    remaining_min: Decimal | None = None
    remaining_max: Decimal | None = None
    starts_after: date | None = None
    starts_before: date | None = None
    deadline_basis: Literal["effective", "planned", "requested"] = "effective"
    due_missing: bool | None = None
    due_after: date | None = None
    due_before: date | None = None
    late: bool | None = None
    replanning: bool | None = None
    sort: Literal[
        "reference",
        "title",
        "responsible",
        "section",
        "site",
        "speciality",
        "section_id",
        "site_id",
        "park",
        "park_priority",
        "priority",
        "status",
        "client",
        "beneficiary",
        "prescriber",
        "technical_contact",
        "budget_code",
        "nature",
        "start_date",
        "requested_end_date",
        "planned_end_date",
        "planned_hours",
        "consumed_hours",
        "remaining_hours",
        "progress",
    ] = "reference"
    descending: bool = False


class ReportStudy(StudyRead):
    responsible: str
    section: str
    site: str
    speciality: str
    park: str
    park_priority: str
    priority: str
    priority_rank: int | None = None
    status: str
    finished: bool
    late: bool
    replanning: bool
    progress: Decimal | None
    consumed_in_period: Decimal
    projected_hours: Decimal = Decimal(0)
    projection_start: date | None = None
    projection_end: date | None = None


class MonthLoad(BaseModel):
    month: date
    load: Decimal
    capacity: Decimal
    available: Decimal


class PersonLoad(BaseModel):
    user_id: UUID
    name: str
    capacity: Decimal
    load: Decimal
    available: Decimal
    rate: Decimal | None


class ReportRead(BaseModel):
    start_date: date
    end_date: date
    studies: list[ReportStudy]
    people: list[PersonLoad]
    timeline: list[MonthLoad]
    indicators: dict[str, int]
    consumed: Decimal
    consumed_in_period: Decimal
    remaining: Decimal
    parks: list[ParkLoad]


def dates(start: date, end: date) -> list[date]:
    return [start + timedelta(days=i) for i in range((end - start).days + 1)]


def workdays(start: date, end: date) -> list[date]:
    return [d for d in dates(start, end) if d.weekday() < 5]


def next_workday(day: date) -> date:
    return day + timedelta(days=7 - day.weekday()) if day.weekday() >= 5 else day


def day_capacity(
    person: WorkforceRead, day: date, skill: UUID | tuple[UUID, ...] | None
) -> Decimal:
    if day.weekday() >= 5 or not person.active:
        return Decimal(0)
    factor = (
        next((m.percentage for m in person.months if m.month == day.replace(day=1)), Decimal(100))
        / 100
    )
    specialty = (
        sum(
            (
                s.percentage
                for s in person.specialities
                if s.skill_id in (skill if isinstance(skill, tuple) else (skill,))
            ),
            Decimal(0),
        )
        / 100
        if skill
        else Decimal(1)
    )
    return person.daily_hours * factor * specialty


class ReportingService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = PlanningRepository(session)

    def matches(self, row: ReportStudy, f: StudyFilters) -> bool:
        for key, attr in {
            "site": "site_id",
            "section": "section_id",
            "responsible": "responsible_id",
            "park": "vehicle_park_id",
            "priority": "priority_id",
            "status": "status_id",
            "park_priority": "park_priority",
            "nature": "nature",
            "late": "late",
            "replanning": "replanning",
            "finished": "finished",
        }.items():
            value = getattr(f, key)
            if not f.includes(key, getattr(row, attr)) or (
                value is not None and getattr(row, attr) != value
            ):
                return False
        if f.choices("skill") and not any(
            str(skill) in f.choices("skill") for skill in row.required_skill_ids
        ):
            return False
        if f.skill and f.skill not in row.required_skill_ids:
            return False
        for key in (
            "client",
            "beneficiary",
            "prescriber",
            "technical_contact",
            "budget_code",
            "reference",
            "title",
        ):
            if getattr(f, key).casefold() not in getattr(row, key).casefold():
                return False
        if f.q.casefold() not in f"{row.reference} {row.title} {row.description}".casefold():
            return False
        for key, value in (
            ("planned", row.planned_hours),
            ("consumed", row.consumed_hours),
            ("remaining", row.remaining_hours),
        ):
            low, high = getattr(f, f"{key}_min"), getattr(f, f"{key}_max")
            if (
                low is not None
                and (value is None or value < low)
                or high is not None
                and (value is None or value > high)
            ):
                return False
        due = (
            row.requested_end_date
            if f.deadline_basis == "requested"
            else row.planned_end_date
            if f.deadline_basis == "planned"
            else row.planned_end_date or row.requested_end_date
        )
        if f.due_missing is not None and (due is None) != f.due_missing:
            return False
        if (f.due_after or f.due_before) and due is None:
            return False
        return not (
            f.starts_after
            and row.start_date < f.starts_after
            or f.starts_before
            and row.start_date > f.starts_before
            or f.due_after
            and due is not None
            and due < f.due_after
            or f.due_before
            and due is not None
            and due > f.due_before
        )

    def report(
        self, filters: StudyFilters, start: date | None = None, end: date | None = None
    ) -> ReportRead:
        site, section = PlanningService(self.session, self.actor).scope(filters.section)
        from app.modules.studies.options import creation_options

        options = creation_options(self.session, self.actor, include_inactive=True)
        for value, allowed in (
            (filters.site, {s.id for s in options.sites}),
            (filters.section, {s.id for s in options.sections}),
            (filters.responsible, {p.id for p in options.people}),
        ):
            if value is not None and value not in allowed:
                raise DomainError(403, "Filtre hors du périmètre autorisé")
        forward = start is None
        today = date.today()
        raw = self.repo.studies(site, section)
        labels = self.repo.labels()
        if forward:
            start = today
            end = max(
                [today]
                + [
                    max(
                        next_workday(max(today, s.start_date)),
                        s.planned_end_date or s.requested_end_date,
                    )
                    for s, _, _, _, status in raw
                    if status.code != "TERMINEE"
                ]
            )
            end = end.replace(day=monthrange(end.year, end.month)[1])
        assert start is not None
        if end is None or end < start:
            raise DomainError(422, "La fin doit suivre le début")
        if (end - start).days > 36600:
            raise DomainError(422, "La période ne peut pas dépasser 100 ans")
        for key, allowed_ids in (
            ("site", {str(s.id) for s in options.sites}),
            ("section", {str(s.id) for s in options.sections}),
            ("responsible", {str(p.id) for p in options.people}),
        ):
            if set(filters.choices(key)) - allowed_ids:
                raise DomainError(403, "Filtre hors du périmètre autorisé")
        consumed = self.repo.consumed(start, end)
        studies: list[ReportStudy] = []
        loads: dict[UUID, Decimal] = {}
        days = dates(start, end) if forward else []
        daily = dict.fromkeys(days, Decimal(0))
        for study, user, park, priority, status in raw:
            due = study.planned_end_date or study.requested_end_date
            if forward and status.code == "TERMINEE":
                continue
            if (
                not forward
                and not filters.portfolio
                and (study.start_date > end or due < start)
                and not consumed.get(study.id)
            ):
                continue
            base = study_read(StudyRepository(self.session), study)
            late = status.code != "TERMINEE" and due < today
            row = ReportStudy(
                section=labels.get(study.section_id, "") if study.section_id else "À affecter",
                site=labels.get(study.site_id, "") if study.site_id else "À orienter",
                speciality=", ".join(sorted(labels.get(s, "") for s in base.required_skill_ids)),
                **base.model_dump(),
                responsible=user.display_name if user else "À affecter",
                park=park.label,
                park_priority=park.priority.value,
                priority=priority.label,
                priority_rank=priority.rank,
                finished=status.code == "TERMINEE",
                late=late,
                replanning=base.status_code == "A_REPLANIFIER",
                progress=(study.consumed_hours / study.planned_hours * 100).quantize(Decimal(".01"))
                if study.planned_hours
                else None,
                consumed_in_period=consumed.get(study.id, Decimal(0)),
            )
            if not self.matches(row, filters):
                continue
            if forward:
                first = next_workday(max(today, row.start_date))
                last = max(first, due)
                row.projection_start, row.projection_end = first, last
                wd = workdays(first, last)
                row.projected_hours = max(
                    Decimal(0), row.remaining_hours or Decimal(0)
                ) * skill_fraction(row.skill_distribution, filters.selected_skills)
                if user:
                    loads[user.id] = loads.get(user.id, Decimal(0)) + row.projected_hours
                for index, day in enumerate(wd):
                    # Preserve the complete remainder despite rounding.
                    part = (row.projected_hours * (index + 1) / len(wd)).quantize(
                        Decimal(".0001")
                    ) - (row.projected_hours * index / len(wd)).quantize(Decimal(".0001"))
                    daily[day] = daily.get(day, Decimal(0)) + part
            studies.append(row)
        studies.sort(
            key=lambda s: (getattr(s, filters.sort) is None, getattr(s, filters.sort), s.reference),
            reverse=filters.descending,
        )
        workforce = WorkforceService(self.session, self.actor).page()
        assigned = {s.responsible_id for s in studies}
        people = [
            p
            for p in workforce
            if (p.role in ("RESPONSABLE_PROJET", "CHEF_SECTION") or p.id in assigned)
            and p.active
            and filters.includes("site", p.site_id)
            and filters.includes("section", p.section_id)
            and filters.includes("responsible", p.id)
            and (not filters.responsible or p.id == filters.responsible)
            and (not filters.section or p.section_id == filters.section or p.id in assigned)
            and (not filters.site or p.site_id == filters.site or p.id in assigned)
        ]
        people_rows = []
        for p in people:
            hours = sum(
                (day_capacity(p, d, filters.selected_skills) for d in workdays(start, end)),
                Decimal(0),
            ).quantize(Decimal(".01"))
            load = loads.get(p.id, Decimal(0))
            people_rows.append(
                PersonLoad(
                    user_id=p.id,
                    name=p.name,
                    capacity=hours,
                    load=load,
                    available=hours - load,
                    rate=(load / hours * 100).quantize(Decimal(".01")) if hours else None,
                )
            )
        monthly: dict[date, MonthLoad] = {}
        for day in days:
            month = day.replace(day=1)
            month_row = monthly.setdefault(
                month,
                MonthLoad(month=month, load=Decimal(0), capacity=Decimal(0), available=Decimal(0)),
            )
            month_row.load += daily[day]
            month_row.capacity += sum(
                (day_capacity(p, day, filters.selected_skills) for p in people), Decimal(0)
            )
            month_row.available = month_row.capacity - month_row.load
        timeline = list(monthly.values())
        groups: dict[UUID, ParkLoad] = {}
        for s in studies:
            group = groups.setdefault(
                s.vehicle_park_id,
                ParkLoad(
                    id=s.vehicle_park_id,
                    label=s.park,
                    consumed=Decimal(0),
                    remaining=Decimal(0),
                    load=Decimal(0),
                    completed=0,
                    total=0,
                    progress=Decimal(0),
                ),
            )
            group.priority = s.park_priority
            group.late += int(s.late)
            group.replanning += int(s.replanning)
            group.consumed += s.consumed_hours
            group.remaining += (
                max(Decimal(0), s.remaining_hours or Decimal(0))
                * skill_fraction(s.skill_distribution, filters.selected_skills)
                if not s.finished
                else 0
            )
            group.load += s.projected_hours
            group.completed += int(s.finished)
            group.total += 1
            group.progress = (Decimal(group.completed) / group.total * 100).quantize(Decimal(".01"))
        return ReportRead(
            parks=list(groups.values()),
            start_date=start,
            end_date=end,
            studies=studies,
            people=people_rows,
            timeline=timeline,
            indicators={
                "études": len(studies),
                "terminées": sum(s.finished for s in studies),
                "ouvertes": sum(s.status_code == "OUVERTE" for s in studies),
                "à planifier": sum(s.status_code == "A_PLANIFIER" for s in studies),
                "en cours": sum(s.status_code == "EN_COURS" for s in studies),
                "à replanifier": sum(s.replanning for s in studies),
                "bloquées": sum(s.status == "Bloquée" for s in studies),
                "sans estimation": sum(s.planned_hours is None for s in studies),
            },
            consumed=sum((s.consumed_hours for s in studies), Decimal(0)),
            consumed_in_period=sum((s.consumed_in_period for s in studies), Decimal(0)),
            remaining=sum(
                (
                    max(Decimal(0), s.remaining_hours or Decimal(0))
                    * skill_fraction(s.skill_distribution, filters.selected_skills)
                    for s in studies
                    if not s.finished
                ),
                Decimal(0),
            ),
        )
