from datetime import date
from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select, true
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.modules.administration.repository import AuditRepository
from app.modules.sites.models import Site
from app.modules.studies.models import Study, StudyAssignment, StudyPriority
from app.modules.studies.repository import StudyRepository
from app.modules.studies.service import study_read
from app.modules.time_tracking.models import ActivityCategory, TimeEntry
from app.modules.time_tracking.schemas import (
    DashboardStudy,
    TimeEntryPage,
    TimeEntryRead,
    TimeEntryWrite,
)
from app.modules.users.repository import UserRepository
from app.modules.vehicle_parks.models import VehiclePark


class TimeTrackingService:
    def __init__(self, session: Session, actor_id: UUID, permissions: frozenset[str]) -> None:
        self.session, self.actor_id, self.permissions = session, actor_id, permissions
        self.audit = AuditRepository(session)

    def require(self) -> None:
        if "time_entries.manage" not in self.permissions:
            raise DomainError(403, "Action non autorisée")

    def section_scope(self) -> UUID | None:
        profile = UserRepository(self.session).profile(self.actor_id)
        if profile.role_code != "CHEF_SECTION":
            return None
        from app.core.security import Actor
        from app.modules.planning.service import PlanningService

        return PlanningService(
            self.session,
            Actor(self.actor_id, self.permissions, profile.role_code, profile.role_code),
        ).scope()[1]

    def save(self, payload: TimeEntryWrite, entry_id: UUID | None = None) -> TimeEntryRead:
        self.require()
        UserRepository(self.session).lock_writes()
        entry = self.session.get(TimeEntry, entry_id) if entry_id else None
        if entry_id and entry is None:
            raise DomainError(404, "Pointage introuvable")
        if entry and entry.user_id != self.actor_id:
            raise DomainError(403, "Action non autorisée")
        section = self.section_scope()
        if entry and entry.study_id and section is not None:
            previous_study = self.session.get(Study, entry.study_id)
            if previous_study is None or previous_study.section_id != section:
                raise DomainError(403, "Pointage hors de votre section")
        if payload.study_id and section is not None:
            study = self.session.get(Study, payload.study_id)
            if study is None or study.section_id != section:
                raise DomainError(403, "Étude hors de votre section")
        if payload.study_id:
            assigned = self.session.scalar(
                select(StudyAssignment.id).where(
                    StudyAssignment.study_id == payload.study_id,
                    StudyAssignment.responsible_id == self.actor_id,
                )
            )
            if assigned is None:
                raise DomainError(422, "Cette étude ne vous est pas affectée")
        if payload.entry_date > date.today():
            raise DomainError(422, "Un pointage ne peut pas être futur")
        if payload.category_id:
            category = self.session.get(ActivityCategory, payload.category_id)
            if category is None or not category.is_active:
                raise DomainError(422, "Catégorie absente ou désactivée")
        daily = select(func.coalesce(func.sum(TimeEntry.hours), 0)).where(
            TimeEntry.user_id == self.actor_id, TimeEntry.entry_date == payload.entry_date
        )
        if entry_id:
            daily = daily.where(TimeEntry.id != entry_id)
        limit = UserRepository(self.session).profile(self.actor_id).daily_hours
        if (self.session.scalar(daily) or Decimal("0")) + payload.hours > limit:
            raise DomainError(422, f"Le total quotidien ne peut pas dépasser {limit} heures")
        before = TimeEntryRead.model_validate(entry).model_dump(mode="json") if entry else None
        old_study = entry.study_id if entry else None
        if entry is None:
            entry = TimeEntry(user_id=self.actor_id, **payload.model_dump())
            self.session.add(entry)
        else:
            for key, value in payload.model_dump().items():
                setattr(entry, key, value)
        self.session.flush()
        for study_id in {old_study, entry.study_id} - {None}:
            study = self.session.get(Study, study_id)
            if study:
                study.consumed_hours = self.session.scalar(
                    select(func.coalesce(func.sum(TimeEntry.hours), 0)).where(
                        TimeEntry.study_id == study_id
                    )
                ) or Decimal("0")
        self.audit.add(
            self.actor_id,
            "created" if entry_id is None else "updated",
            "time-entries",
            entry.id,
            before,
            TimeEntryRead.model_validate(entry).model_dump(mode="json"),
        )
        self.session.commit()
        return TimeEntryRead.model_validate(entry)

    def page(
        self, offset: int, limit: int, start_date: date | None = None, end_date: date | None = None
    ) -> TimeEntryPage:
        self.require()
        query = (
            select(TimeEntry)
            .where(TimeEntry.user_id == self.actor_id)
            .order_by(TimeEntry.entry_date.desc(), TimeEntry.id)
        )
        section = self.section_scope()
        if section is not None:
            query = query.where(
                (TimeEntry.study_id.is_(None))
                | TimeEntry.study_id.in_(select(Study.id).where(Study.section_id == section))
            )
        if start_date and end_date and start_date > end_date:
            raise DomainError(422, "Période inversée")
        if start_date:
            query = query.where(TimeEntry.entry_date >= start_date)
        if end_date:
            query = query.where(TimeEntry.entry_date <= end_date)
        total = self.session.scalar(select(func.count()).select_from(query.subquery())) or 0
        items = list(self.session.scalars(query.offset(offset).limit(limit)))
        return TimeEntryPage(
            items=[TimeEntryRead.model_validate(item) for item in items], total=total
        )

    def dashboard(self) -> list[DashboardStudy]:
        self.require()
        studies = self.session.scalars(
            select(Study)
            .join(StudyAssignment)
            .where(StudyAssignment.responsible_id == self.actor_id)
            .order_by(Study.requested_end_date)
        ).all()
        result = []
        section = self.section_scope()
        for study in studies:
            if section is not None and study.section_id != section:
                continue
            remaining = (
                study.planned_hours - study.consumed_hours
                if study.planned_hours is not None
                else None
            )
            current = study_read(StudyRepository(self.session), study)
            park = self.session.get(VehiclePark, study.vehicle_park_id)
            priority = self.session.get(StudyPriority, study.priority_id)
            site = self.session.get(Site, study.site_id)
            result.append(
                DashboardStudy(
                    nature=study.nature,
                    park_priority=park.priority.value if park else None,
                    site=site.label if site else "",
                    skill_distribution=current.skill_distribution,
                    vehicle_park=park.label if park else "",
                    priority=priority.label if priority else "",
                    progress_percent=(
                        min(Decimal("100"), study.consumed_hours / study.planned_hours * 100)
                        if study.planned_hours
                        else None
                    ),
                    id=study.id,
                    reference=study.reference,
                    title=study.title,
                    planned_hours=study.planned_hours,
                    consumed_hours=study.consumed_hours,
                    remaining_hours=remaining,
                    requested_end_date=study.requested_end_date,
                    planned_end_date=study.planned_end_date,
                    status=current.status,
                    requires_replanning=current.status_code == "A_REPLANIFIER",
                )
            )
        return result

    def summary(
        self, start_date: date | None = None, end_date: date | None = None
    ) -> dict[str, Decimal]:
        self.require()
        section = self.section_scope()
        if start_date and end_date and start_date > end_date:
            raise DomainError(422, "Période inversée")
        rows = self.session.execute(
            select(TimeEntry.category_id, func.sum(TimeEntry.hours))
            .where(TimeEntry.user_id == self.actor_id)
            .where(
                true()
                if section is None
                else (
                    (TimeEntry.study_id.is_(None))
                    | TimeEntry.study_id.in_(select(Study.id).where(Study.section_id == section))
                )
            )
            .where(TimeEntry.entry_date >= start_date if start_date else true())
            .where(TimeEntry.entry_date <= end_date if end_date else true())
            .group_by(TimeEntry.category_id)
        ).all()
        result: dict[str, Decimal] = {}
        for category_id, hours in rows:
            category = self.session.get(ActivityCategory, category_id) if category_id else None
            label = category.label if category else "Études"
            result[label] = result.get(label, Decimal("0")) + hours
        return result
