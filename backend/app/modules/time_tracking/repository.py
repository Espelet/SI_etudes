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
