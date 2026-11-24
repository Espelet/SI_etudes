"""Validate weekly time-entry reviews within the reviewer’s authorized perimeter."""

import hashlib
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository
from app.modules.planning.models import WeeklyReview
from app.modules.planning.review_repository import ReviewRepository
from app.modules.planning.workforce import WorkforceService
from app.modules.time_tracking.schemas import TimeEntryRead
from app.modules.users.repository import UserRepository


class ReviewEntry(TimeEntryRead):
    label: str
    updated_at: datetime


def entry_revision(user_id: UUID, week: date, entries: list[ReviewEntry]) -> str:
    return hashlib.sha256(
        (f"{user_id}:{week}\n" + "\n".join(e.model_dump_json() for e in entries)).encode()
    ).hexdigest()


class ReviewWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    revision: str = Field(min_length=64, max_length=64)
    comment: str = Field(default="", max_length=1000)


class ReviewRead(BaseModel):
    user_id: UUID
    name: str
    week: date
    end_date: date
    entries: list[ReviewEntry]
    total: Decimal
    daily: dict[date, Decimal]
    status: Literal["pending", "reviewed", "changed"]
    revision: str
    reviewer_id: UUID | None
    reviewed_at: datetime | None
    comment: str
    can_review: bool


def week_bounds(week: date) -> tuple[date, date]:
    if week.weekday() != 0:
        raise DomainError(422, "La semaine doit être indiquée par son lundi")
    if week > date.today():
        raise DomainError(422, "La semaine ne peut pas être future")
    return week, week + timedelta(days=6)


class ReviewService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = ReviewRepository(session)

    def page(self, week: date) -> list[ReviewRead]:
        self.actor.require("time_reviews.manage")
        start, end = week_bounds(week)
        result = []
        for person in WorkforceService(self.session, self.actor).page():
            if person.role not in ("RESPONSABLE_PROJET", "CHEF_SECTION"):
                continue
            entries = [
                ReviewEntry(
                    **TimeEntryRead.model_validate(e).model_dump(),
                    label=label,
                    updated_at=e.updated_at,
                )
                for e, label in self.repo.entries(person.id, start, end)
            ]
            revision = entry_revision(person.id, week, entries)
            previous = self.repo.get(person.id, week)
            daily = {start + timedelta(days=i): Decimal(0) for i in range(7)}
            for entry in entries:
                daily[entry.entry_date] += entry.hours
            result.append(
                ReviewRead(
                    user_id=person.id,
                    name=person.name,
                    week=week,
                    end_date=end,
                    entries=entries,
                    total=sum(daily.values(), Decimal(0)),
                    daily=daily,
                    revision=revision,
                    status="pending"
                    if previous is None
                    else "reviewed"
                    if previous.revision == revision
                    else "changed",
                    reviewer_id=previous.reviewer_id if previous else None,
                    reviewed_at=previous.reviewed_at if previous else None,
                    comment=previous.comment if previous else "",
                    can_review=end < date.today(),
                )
            )
        return result

    def confirm(self, user_id: UUID, week: date, payload: ReviewWrite) -> ReviewRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "time_reviews.manage")
        row = next((r for r in self.page(week) if r.user_id == user_id), None)
        if row is None:
            raise DomainError(403, "Responsable hors de votre périmètre")
        if not row.can_review:
            raise DomainError(422, "Le contrôle porte sur une semaine terminée")
        if row.revision != payload.revision:
            raise DomainError(
                409, "Les pointages ont changé. Rechargez la semaine avant de confirmer."
            )
        if row.status == "reviewed":
            raise DomainError(409, "Cette version de la semaine est déjà contrôlée")
        stored = self.repo.get(user_id, week)
        if stored is None:
            stored = WeeklyReview(user_id=user_id, week=week)
            self.session.add(stored)
        stored.revision = row.revision
        stored.reviewer_id = self.actor.id
        stored.reviewed_at = datetime.now(UTC)
        stored.comment = payload.comment
        AuditRepository(self.session).add(
            self.actor.id,
            "weekly_reviewed",
            "weekly-time-reviews",
            user_id,
            row.model_dump(mode="json"),
            {
                "week": str(week),
                "revision": row.revision,
                "comment": payload.comment,
                "total": str(row.total),
                "reviewed_at": stored.reviewed_at.isoformat(),
            },
        )
        self.session.commit()
        return next(r for r in self.page(week) if r.user_id == user_id)
