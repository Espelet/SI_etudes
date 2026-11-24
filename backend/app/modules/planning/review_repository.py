"""Read and persist weekly review records and the associated time-entry data."""

from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.planning.models import WeeklyReview
from app.modules.studies.models import Study
from app.modules.time_tracking.models import ActivityCategory, TimeEntry


class ReviewRepository:
    def __init__(self, session: Session):
        self.session = session

    def entries(self, user_id: UUID, start: date, end: date) -> list[tuple[TimeEntry, str]]:
        rows = self.session.execute(
            select(TimeEntry, Study.reference, ActivityCategory.label)
            .outerjoin(Study, Study.id == TimeEntry.study_id)
            .outerjoin(ActivityCategory, ActivityCategory.id == TimeEntry.category_id)
            .where(TimeEntry.user_id == user_id, TimeEntry.entry_date.between(start, end))
            .order_by(TimeEntry.entry_date, TimeEntry.id)
        )
        return [(entry, reference or category or "Activité") for entry, reference, category in rows]

    def get(self, user_id: UUID, week: date) -> WeeklyReview | None:
        return self.session.get(WeeklyReview, (user_id, week))
