"""Manage scoped monthly availability, daily limits and specialty shares for team members."""

from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository, ReferenceRepository
from app.modules.planning.models import MonthlyCapacity
from app.modules.planning.repository import PlanningRepository
from app.modules.planning.service import PlanningService
from app.modules.users.repository import UserRepository


class Allocation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    skill_id: UUID
    percentage: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)


class WorkforceWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    daily_hours: Decimal = Field(ge=0, le=24, max_digits=4, decimal_places=2)
    specialities: list[Allocation] = Field(max_length=2)

    @model_validator(mode="after")
    def allocations(self) -> "WorkforceWrite":
        if len({a.skill_id for a in self.specialities}) != len(self.specialities):
            raise ValueError("Une spécialité ne peut être attribuée deux fois")
        if sum(a.percentage for a in self.specialities) > 100:
            raise ValueError("Le total des spécialités ne peut pas dépasser 100 %")
        return self


class MonthWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    percentage: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)


class MonthRead(MonthWrite):
    month: date


class WorkforceRead(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    site_id: UUID | None
    section_id: UUID | None
    active: bool
    daily_hours: Decimal
    specialities: list[Allocation]
    months: list[MonthRead]


class WorkforceService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.users = UserRepository(session)

    def page(self) -> list[WorkforceRead]:
        site, section = PlanningService(self.session, self.actor).scope()
        repo = PlanningRepository(self.session)
        people = {u.id: u for u in repo.team(site, section)}
        if self.actor.can_test_roles and self.actor.actual_role_code == "ADMIN":
            own = self.users.get(self.actor.id)
            if own:
                people[own.id] = own
        result = []
        for user in people.values():
            profile = self.users.profile(user.id)
            result.append(
                WorkforceRead(
                    id=user.id,
                    name=user.display_name,
                    email=user.email,
                    role=profile.role_code,
                    site_id=profile.site_id,
                    section_id=profile.section_id,
                    active=user.is_active,
                    daily_hours=profile.daily_hours,
                    months=[
                        MonthRead(month=m.month, percentage=m.percentage)
                        for m in repo.months(user.id)
                    ],
                    specialities=[
                        Allocation(skill_id=s.skill_id, percentage=s.percentage)
                        for s in self.users.skill_allocations(user.id)
                    ],
                )
            )
        return result

    def save_month(self, user_id: UUID, month: date, payload: MonthWrite) -> MonthRead:
        lock_and_authorize(self.users, self.actor, "workforce.manage")
        if month.day != 1:
            raise DomainError(422, "Le mois doit être indiqué par son premier jour")
        if user_id not in {u.id for u in self.page()}:
            raise DomainError(403, "Utilisateur hors de votre bureau d’études")
        current = next(
            (m for m in PlanningRepository(self.session).months(user_id) if m.month == month), None
        )
        before: dict[str, object] | None = (
            {"month": str(month), "percentage": str(current.percentage)} if current else None
        )
        if current is None:
            current = MonthlyCapacity(user_id=user_id, month=month, percentage=payload.percentage)
            self.session.add(current)
        else:
            current.percentage = payload.percentage
        result = MonthRead(month=month, percentage=payload.percentage)
        AuditRepository(self.session).add(
            self.actor.id,
            "updated",
            "monthly-capacities",
            user_id,
            before,
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result

    def save(self, user_id: UUID, payload: WorkforceWrite) -> WorkforceRead:
        lock_and_authorize(self.users, self.actor, "workforce.manage")
        before = next((u for u in self.page() if u.id == user_id), None)
        if before is None:
            raise DomainError(403, "Utilisateur hors de votre bureau d’études")
        references = ReferenceRepository(self.session)
        for allocation in payload.specialities:
            skill = references.get("skills", allocation.skill_id)
            if skill is None or not skill.is_active:
                raise DomainError(422, "Spécialité absente ou désactivée")
        self.users.profile(user_id).daily_hours = payload.daily_hours
        self.users.set_skills(user_id, [a.skill_id for a in payload.specialities])
        self.session.flush()
        percentages = {a.skill_id: a.percentage for a in payload.specialities}
        for stored in self.users.skill_allocations(user_id):
            stored.percentage = percentages[stored.skill_id]
        self.session.flush()
        result = next(u for u in self.page() if u.id == user_id)
        AuditRepository(self.session).add(
            self.actor.id,
            "updated",
            "workforce",
            user_id,
            before.model_dump(mode="json"),
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result
