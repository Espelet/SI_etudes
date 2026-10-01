"""Database reads and persistence operations for activity categories and time entries, using the
caller-owned session.
"""

from datetime import date
from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.studies.models import Study, StudyAssignment
from app.modules.time_tracking.models import ActivityCategory, TimeEntry


class TimeRepository:
    def __init__(self, session: Session):
        self.session = session

    def assigned(self, study_id: UUID, user_id: UUID) -> bool:
        return (
            self.session.scalar(
                select(StudyAssignment.id).where(
                    StudyAssignment.study_id == study_id,
                    StudyAssignment.responsible_id == user_id,
                )
            )
            is not None
        )

    def in_section(self, study_id: UUID, section_id: UUID | None) -> bool:
        study = self.session.get(Study, study_id)
        return study is not None and section_id is not None and study.section_id == section_id

    def active_category(self, category_id: UUID | None) -> bool:
        category = self.session.get(ActivityCategory, category_id) if category_id else None
        return category is not None and category.is_active

    def create(
        self,
        user_id: UUID,
        day: date,
        study_id: UUID | None,
        category_id: UUID | None,
        hours: Decimal,
    ) -> TimeEntry:
        entry = TimeEntry(
            user_id=user_id, entry_date=day, study_id=study_id, category_id=category_id, hours=hours
        )
        self.session.add(entry)
        self.session.flush()
        return entry

    def refresh_consumed(self, study_id: UUID) -> None:
        study = self.session.get(Study, study_id)
        if study:
            study.consumed_hours = self.session.scalar(
                select(func.coalesce(func.sum(TimeEntry.hours), 0)).where(
                    TimeEntry.study_id == study_id
                )
            ) or Decimal(0)

    def summary_rows(
        self,
        user_id: UUID,
        section_id: UUID | None,
        start_date: date | None,
        end_date: date | None,
    ) -> list[tuple[str | None, Decimal]]:
        """Aggregate hours and category labels together, without per-category queries."""
        query = (
            select(ActivityCategory.label, func.sum(TimeEntry.hours))
            .select_from(TimeEntry)
            .outerjoin(ActivityCategory, ActivityCategory.id == TimeEntry.category_id)
            .where(TimeEntry.user_id == user_id)
            .group_by(TimeEntry.category_id, ActivityCategory.label)
        )
        # Keep non-study activities in the section view, as in the entry list.
        if section_id is not None:
            query = query.where(
                TimeEntry.study_id.is_(None)
                | TimeEntry.study_id.in_(select(Study.id).where(Study.section_id == section_id))
            )
        if start_date:
            query = query.where(TimeEntry.entry_date >= start_date)
        if end_date:
            query = query.where(TimeEntry.entry_date <= end_date)
        return [(label, hours) for label, hours in self.session.execute(query)]
