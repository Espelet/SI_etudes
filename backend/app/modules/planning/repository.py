"""Database reads and persistence operations for capacity, workload and reporting, using the
caller-owned session.
"""

from datetime import date
from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.planning.models import Capacity, MonthlyCapacity, PlanningPeriod
from app.modules.sites.models import Section, Site
from app.modules.studies.models import Study, StudyAssignment, StudyPriority, StudyStatus
from app.modules.time_tracking.models import TimeEntry
from app.modules.users.models import Skill, User, UserProfile
from app.modules.vehicle_parks.models import VehiclePark


class PlanningRepository:
    def __init__(self, session: Session):
        self.session = session

    def demo_section(self) -> Section | None:
        return self.session.scalar(select(Section).where(Section.code == "DEMO_SECTION"))

    def labels(self) -> dict[UUID, str]:
        query = select(Section.id, Section.label).union_all(
            select(Site.id, Site.label), select(Skill.id, Skill.label)
        )
        return {row.id: row.label for row in self.session.execute(query)}

    def months(self, user_id: UUID) -> list[MonthlyCapacity]:
        return list(
            self.session.scalars(
                select(MonthlyCapacity)
                .where(MonthlyCapacity.user_id == user_id)
                .order_by(MonthlyCapacity.month)
            )
        )

    def consumed(self, start: date, end: date) -> dict[UUID, Decimal]:
        query = (
            select(TimeEntry.study_id, func.sum(TimeEntry.hours))
            .where(
                TimeEntry.study_id.is_not(None),
                TimeEntry.entry_date >= start,
                TimeEntry.entry_date <= end,
            )
            .group_by(TimeEntry.study_id)
        )
        return {study: hours for study, hours in self.session.execute(query)}

    def periods(self) -> list[PlanningPeriod]:
        return list(
            self.session.scalars(select(PlanningPeriod).order_by(PlanningPeriod.start_date))
        )

    def period(self, period_id: UUID) -> PlanningPeriod | None:
        return self.session.get(PlanningPeriod, period_id)

    def people(self, site: UUID | None, section: UUID | None) -> list[User]:
        query = (
            select(User)
            .join(UserProfile)
            .where(
                User.is_active,
                (UserProfile.role_code.in_(("RESPONSABLE_PROJET", "CHEF_SECTION")))
                | User.id.in_(select(StudyAssignment.responsible_id)),
            )
        )
        if site:
            query = query.where(UserProfile.site_id == site)
        if section:
            query = query.where(UserProfile.section_id == section)
        return list(self.session.scalars(query.order_by(User.display_name)))

    def team(self, site: UUID | None, section: UUID | None) -> list[User]:
        query = select(User).join(UserProfile)
        if site:
            query = query.where(UserProfile.site_id == site)
        if section:
            query = query.where(UserProfile.section_id == section)
        return list(self.session.scalars(query.order_by(User.display_name, User.id)))

    def studies(
        self, site: UUID | None, section: UUID | None
    ) -> list[tuple[Study, User | None, VehiclePark, StudyPriority, StudyStatus]]:
        query = (
            select(Study, User, VehiclePark, StudyPriority, StudyStatus)
            .outerjoin(StudyAssignment, StudyAssignment.study_id == Study.id)
            .outerjoin(User, User.id == StudyAssignment.responsible_id)
            .join(VehiclePark, VehiclePark.id == Study.vehicle_park_id)
            .join(StudyPriority, StudyPriority.id == Study.priority_id)
            .join(StudyStatus, StudyStatus.id == Study.status_id)
        )
        if site:
            query = query.where(Study.site_id == site)
        if section:
            query = query.where(Study.section_id == section)
        return [tuple(row) for row in self.session.execute(query.order_by(Study.reference))]

    def capacity(self, period_id: UUID, user_id: UUID) -> Capacity | None:
        return self.session.scalar(
            select(Capacity).where(Capacity.period_id == period_id, Capacity.user_id == user_id)
        )
