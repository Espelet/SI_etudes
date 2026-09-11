from datetime import date, timedelta
from decimal import Decimal
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository
from app.modules.planning.models import Capacity, PlanningPeriod
from app.modules.planning.repository import PlanningRepository
from app.modules.planning.schemas import (
    CapacityWrite,
    LoadRow,
    ParkLoad,
    PeriodRead,
    PeriodWrite,
    PlanningRead,
    StudyLoad,
)
from app.modules.studies.repository import StudyRepository
from app.modules.users.repository import UserRepository


class PlanningService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = PlanningRepository(session)

    def scope(self, section: UUID | None = None) -> tuple[UUID | None, UUID | None]:
        self.actor.require("planning.manage")
        if self.actor.role_code in ("PILOTE_CENTRAL", "ADMIN"):
            return None, section
        if self.actor.can_test_roles and self.actor.actual_role_code == "ADMIN":
            demo = self.repo.demo_section()
            if demo is None:
                raise DomainError(403, "Créez les données de démonstration pour tester ce profil")
            if self.actor.role_code == "CHEF_SECTION":
                if section is not None and section != demo.id:
                    raise DomainError(403, "Section hors de votre périmètre")
                return demo.site_id, demo.id
            return demo.site_id, section
        profile = UserRepository(self.session).profile(self.actor.id)
        if profile.site_id is None:
            raise DomainError(
                403, "Un rattachement à un site est nécessaire pour le pilotage local"
            )
        if self.actor.role_code == "CHEF_SECTION":
            from app.modules.administration.repository import ReferenceRepository
            from app.modules.sites.models import Section

            own = (
                ReferenceRepository(self.session).get("sections", profile.section_id)
                if profile.section_id
                else None
            )
            if not isinstance(own, Section) or own.site_id != profile.site_id:
                raise DomainError(403, "Un rattachement cohérent à une section est nécessaire")
            if section is not None and section != own.id:
                raise DomainError(403, "Section hors de votre périmètre")
            return profile.site_id, own.id
        return profile.site_id, section

    def periods(self) -> list[PeriodRead]:
        self.scope()
        return [PeriodRead.model_validate(p) for p in self.repo.periods()]

    def create_period(self, payload: PeriodWrite) -> PeriodRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "planning.manage")
        self.scope()
        if any(
            p.start_date <= payload.end_date and p.end_date >= payload.start_date
            for p in self.repo.periods()
        ):
            raise DomainError(409, "Cette période chevauche une période existante")
        period = PlanningPeriod(**payload.model_dump())
        self.session.add(period)
        self.session.flush()
        result = PeriodRead.model_validate(period)
        AuditRepository(self.session).add(
            self.actor.id,
            "created",
            "planning-periods",
            period.id,
            None,
            result.model_dump(mode="json"),
        )
        self.session.commit()
        return result

    def save_capacity(
        self, period_id: UUID, user_id: UUID, payload: CapacityWrite
    ) -> CapacityWrite:
        lock_and_authorize(UserRepository(self.session), self.actor, "workforce.manage")
        site, section = self.scope()
        demo_self = (
            self.actor.can_test_roles
            and self.actor.actual_role_code == "ADMIN"
            and user_id == self.actor.id
            and any(user and user.id == user_id for _, user, *_ in self.repo.studies(site, section))
        )
        if user_id not in {u.id for u in self.repo.people(site, section)} and not demo_self:
            raise DomainError(403, "Responsable hors périmètre ou inactif")
        if self.repo.period(period_id) is None:
            raise DomainError(404, "Période introuvable")
        capacity = self.repo.capacity(period_id, user_id)
        before: dict[str, object] | None = {"hours": str(capacity.hours)} if capacity else None
        if capacity is None:
            capacity = Capacity(period_id=period_id, user_id=user_id, hours=payload.hours)
            self.session.add(capacity)
        else:
            capacity.hours = payload.hours
        self.session.flush()
        AuditRepository(self.session).add(
            self.actor.id,
            "updated",
            "capacities",
            capacity.id,
            before,
            {"hours": str(payload.hours), "user_id": str(user_id), "period_id": str(period_id)},
        )
        self.session.commit()
        return payload

    def load(
        self,
        period_id: UUID,
        section: UUID | None,
        park: UUID | None,
        priority: UUID | None,
        skill: UUID | None,
        kind: str | None,
    ) -> PlanningRead:
        period = self.repo.period(period_id)
        if period is None:
            raise DomainError(404, "Période introuvable")
        return self.calculate(period, section, park, priority, skill, kind, period_id)

    def window(
        self,
        start_date: date | None,
        end_date: date | None,
        section: UUID | None,
        park: UUID | None,
        priority: UUID | None,
        skill: UUID | None,
        kind: str | None,
    ) -> PlanningRead:
        site, scoped_section = self.scope(section)
        if start_date is None:
            start_date = date.today()
            end_date = max(
                [start_date]
                + [
                    max(study.start_date, study.planned_end_date or study.requested_end_date)
                    for study, _, _, _, status in self.repo.studies(site, scoped_section)
                    if status.code != "TERMINEE"
                ]
            )
        if end_date is None or end_date < start_date:
            raise DomainError(422, "La fin doit suivre le début")
        # A transient object only: consultation never persists a planning period.
        period = PlanningPeriod(label="Consultation", start_date=start_date, end_date=end_date)
        return self.calculate(period, section, park, priority, skill, kind)

    def calculate(
        self,
        period: PlanningPeriod,
        section: UUID | None,
        park: UUID | None,
        priority: UUID | None,
        skill: UUID | None,
        kind: str | None,
        saved_period_id: UUID | None = None,
    ) -> PlanningRead:
        site, section = self.scope(section)
        people = {u.id: u for u in self.repo.people(site, section)}
        editable = set(people)
        if self.actor.can_test_roles and self.actor.actual_role_code == "ADMIN":
            editable.add(self.actor.id)
        parks: dict[UUID, ParkLoad] = {}
        rows: list[StudyLoad] = []
        loads: dict[UUID, Decimal] = {}
        unknown: dict[UUID, int] = {}
        today = date.today()
        indicators = dict.fromkeys(
            [
                "en_cours",
                "terminees",
                "bloquees",
                "nouvelles",
                "en_retard",
                "a_replanifier",
                "echeances",
            ],
            0,
        )
        for study, user, vehicle, level, status in self.repo.studies(site, section):
            if park and study.vehicle_park_id != park or priority and study.priority_id != priority:
                continue
            if skill and skill not in StudyRepository(self.session).skills(study.id):
                continue
            if (
                kind == "rac"
                and not study.is_rac
                or kind == "innovation"
                and not study.is_innovation
            ):
                continue
            if kind == "standard" and (study.is_rac or study.is_innovation):
                continue
            end = study.planned_end_date or study.requested_end_date
            if study.start_date > period.end_date:
                continue
            finished = status.code == "TERMINEE"
            if finished and end < period.start_date:
                continue
            if user:
                people.setdefault(user.id, user)
            remaining = (
                study.planned_hours - study.consumed_hours
                if study.planned_hours is not None
                else None
            )
            late = not finished and end < today
            from app.modules.studies.service import study_read

            current = study_read(StudyRepository(self.session), study)
            replanning = current.status_code == "A_REPLANIFIER"
            start = max(today, study.start_date)
            end = max(start, end)
            overlap = max(0, (min(end, period.end_date) - max(start, period.start_date)).days + 1)
            load = (
                (max(Decimal(0), remaining) * overlap / ((end - start).days + 1)).quantize(
                    Decimal(".01")
                )
                if remaining is not None and not finished
                else Decimal(0)
            )
            if user:
                loads[user.id] = loads.get(user.id, Decimal(0)) + load
                unknown[user.id] = unknown.get(user.id, 0) + int(remaining is None and not finished)
            upcoming = not finished and today <= study.requested_end_date <= today + timedelta(
                days=30
            )
            indicators["terminees" if finished else "en_cours"] += 1
            indicators["bloquees"] += int(status.code == "BLOQUEE")
            indicators["nouvelles"] += int(status.code == "OUVERTE")
            indicators["en_retard"] += int(late)
            indicators["a_replanifier"] += int(replanning)
            indicators["echeances"] += int(upcoming)
            group = parks.setdefault(
                vehicle.id,
                ParkLoad(
                    id=vehicle.id,
                    label=vehicle.label,
                    consumed=Decimal(0),
                    remaining=Decimal(0),
                    load=Decimal(0),
                    completed=0,
                    total=0,
                    progress=Decimal(0),
                ),
            )
            group.consumed += study.consumed_hours
            group.remaining += max(Decimal(0), remaining or Decimal(0)) if not finished else 0
            group.load += load
            group.completed += int(finished)
            group.total += 1
            group.progress = (Decimal(group.completed) / group.total * 100).quantize(Decimal(".01"))
            rows.append(
                StudyLoad(
                    id=study.id,
                    reference=study.reference,
                    title=study.title,
                    responsible=user.display_name if user else "À affecter",
                    park=vehicle.label,
                    park_id=vehicle.id,
                    priority=level.label,
                    status=current.status,
                    consumed=study.consumed_hours,
                    remaining=remaining,
                    period_load=load,
                    late=late,
                    replanning=replanning,
                    upcoming=upcoming,
                )
            )
        people_rows = []
        for user in people.values():
            if saved_period_id:
                cap = self.repo.capacity(saved_period_id, user.id)
                hours = cap.hours if cap else None
            else:
                hours = self.window_capacity(user.id, period.start_date, period.end_date)
            load = loads.get(user.id, Decimal(0))
            people_rows.append(
                LoadRow(
                    user_id=user.id,
                    name=user.display_name,
                    capacity=hours,
                    load=load,
                    available=hours - load if hours is not None else None,
                    rate=(load / hours * 100).quantize(Decimal(".01")) if hours else None,
                    unknown_estimates=unknown.get(user.id, 0),
                    capacity_editable=user.id in editable,
                )
            )
        return PlanningRead(
            start_date=period.start_date,
            end_date=period.end_date,
            people=people_rows,
            studies=rows,
            indicators=indicators,
            parks=list(parks.values()),
        )

    def window_capacity(self, user_id: UUID, start: date, end: date) -> Decimal | None:
        total = Decimal(0)
        covered = 0
        for period in self.repo.periods():
            days = max(0, (min(end, period.end_date) - max(start, period.start_date)).days + 1)
            if not days:
                continue
            capacity = self.repo.capacity(period.id, user_id)
            if capacity is None:
                continue
            covered += days
            total += capacity.hours * days / ((period.end_date - period.start_date).days + 1)
        # Partial coverage must not be presented as zero available capacity.
        return total.quantize(Decimal(".01")) if covered == (end - start).days + 1 else None
