"""Personal weekly grid: atomic edits, with optimistic concurrency control."""

from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository
from app.modules.planning.review import ReviewEntry, entry_revision, week_bounds
from app.modules.planning.review_repository import ReviewRepository
from app.modules.time_tracking.repository import TimeRepository
from app.modules.time_tracking.schemas import TimeEntryRead
from app.modules.users.repository import UserRepository


class WeekCell(BaseModel):
    model_config = ConfigDict(extra="forbid")
    entry_date: date
    study_id: UUID | None = None
    category_id: UUID | None = None
    hours: Decimal = Field(ge=0, le=24, max_digits=8, decimal_places=2)

    @model_validator(mode="after")
    def target(self) -> "WeekCell":
        if (self.study_id is None) == (self.category_id is None):
            raise ValueError("Choisir une étude ou une activité")
        return self


class WeekWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: str = Field(min_length=64, max_length=64)
    cells: list[WeekCell] = Field(min_length=1, max_length=500)


class WeekRead(BaseModel):
    week: date
    revision: str
    daily_hours: Decimal
    entries: list[ReviewEntry]
    review_status: str
    review_comment: str


class WeeklyTimeService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = TimeRepository(session)
        self.reviews = ReviewRepository(session)

    def read(self, week: date) -> WeekRead:
        self.actor.require("time_entries.manage")
        start, end = week_bounds(week)
        entries = [
            ReviewEntry(
                **TimeEntryRead.model_validate(e).model_dump(), label=label, updated_at=e.updated_at
            )
            for e, label in self.reviews.entries(self.actor.id, start, end)
        ]
        revision = entry_revision(self.actor.id, week, entries)
        previous = self.reviews.get(self.actor.id, week)
        if self.actor.role_code == "CHEF_SECTION":
            from app.modules.planning.service import PlanningService

            section = PlanningService(self.session, self.actor).scope()[1]
            entries = [
                e for e in entries if not e.study_id or self.repo.in_section(e.study_id, section)
            ]
        return WeekRead(
            week=week,
            revision=revision,
            daily_hours=UserRepository(self.session).profile(self.actor.id).daily_hours,
            entries=entries,
            review_status="pending"
            if previous is None
            else "reviewed"
            if previous.revision == revision
            else "changed",
            review_comment=previous.comment if previous else "",
        )

    def save(self, week: date, payload: WeekWrite) -> WeekRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "time_entries.manage")
        current = self.read(week)
        if current.revision != payload.revision:
            raise DomainError(
                409, "Les pointages ont changé. Rechargez la semaine avant de réessayer."
            )
        _, end = week_bounds(week)
        # Include all personal entries when enforcing the daily ceiling, even historical
        # studies no longer visible to a section head.
        entries = [e for e, _ in self.reviews.entries(self.actor.id, week, end)]
        daily: dict[date, Decimal] = {}
        for entry in entries:
            daily[entry.entry_date] = daily.get(entry.entry_date, Decimal(0)) + entry.hours
        seen = set()
        for cell in payload.cells:
            key = (cell.entry_date, cell.study_id, cell.category_id)
            if key in seen:
                raise DomainError(422, "Une cellule ne peut être envoyée deux fois")
            seen.add(key)
            if (
                not week <= cell.entry_date <= end
                or cell.entry_date > date.today()
                or cell.entry_date.weekday() > 4
            ):
                raise DomainError(422, "Choisir un jour ouvré passé ou courant de cette semaine")
            if cell.study_id:
                if not self.repo.assigned(cell.study_id, self.actor.id):
                    raise DomainError(422, "Cette étude ne vous est pas affectée")
                if self.actor.role_code == "CHEF_SECTION":
                    from app.modules.planning.service import PlanningService

                    if not self.repo.in_section(
                        cell.study_id, PlanningService(self.session, self.actor).scope()[1]
                    ):
                        raise DomainError(403, "Étude hors de votre section")
            elif not self.repo.active_category(cell.category_id):
                raise DomainError(422, "Catégorie absente ou désactivée")
            old = sum(
                (e.hours for e in entries if (e.entry_date, e.study_id, e.category_id) == key),
                Decimal(0),
            )
            daily[cell.entry_date] = daily.get(cell.entry_date, Decimal(0)) - old + cell.hours
        for day in {c.entry_date for c in payload.cells}:
            if daily[day] > current.daily_hours:
                raise DomainError(
                    422, f"Le total du {day} ne peut pas dépasser {current.daily_hours} heures"
                )
        audit = AuditRepository(self.session)
        for cell in payload.cells:
            matching = [
                e
                for e in entries
                if (e.entry_date, e.study_id, e.category_id)
                == (cell.entry_date, cell.study_id, cell.category_id)
            ]
            remaining = cell.hours
            # Preserve existing fragments/identifiers whenever possible. A reduction
            # removes only the surplus; every changed or removed entry is audited.
            for index, entry in enumerate(matching):
                before = TimeEntryRead.model_validate(entry).model_dump(mode="json")
                value = remaining if index == len(matching) - 1 else min(entry.hours, remaining)
                remaining -= value
                if value == entry.hours:
                    continue
                if value == 0:
                    self.session.delete(entry)
                    audit.add(self.actor.id, "deleted", "time-entries", entry.id, before, {})
                else:
                    entry.hours = value
                    audit.add(
                        self.actor.id,
                        "updated",
                        "time-entries",
                        entry.id,
                        before,
                        TimeEntryRead.model_validate(entry).model_dump(mode="json"),
                    )
            if not matching and remaining > 0:
                entry = self.repo.create(
                    self.actor.id, cell.entry_date, cell.study_id, cell.category_id, remaining
                )
                audit.add(
                    self.actor.id,
                    "created",
                    "time-entries",
                    entry.id,
                    None,
                    TimeEntryRead.model_validate(entry).model_dump(mode="json"),
                )
        self.session.flush()
        for study_id in {c.study_id for c in payload.cells if c.study_id}:
            self.repo.refresh_consumed(study_id)
        self.session.commit()
        return self.read(week)
