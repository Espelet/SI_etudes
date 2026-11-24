"""SQLAlchemy persistence mappings for capacity, workload and reporting; schema changes belong in
Alembic migrations.
"""

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class PlanningPeriod(Base):
    __tablename__ = "planning_periods"
    __table_args__ = (CheckConstraint("end_date >= start_date", name="planning_dates"),)
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    label: Mapped[str] = mapped_column(String(160))
    start_date: Mapped[date]
    end_date: Mapped[date]


class Capacity(Base):
    __tablename__ = "capacities"
    __table_args__ = (
        UniqueConstraint("period_id", "user_id", name="capacity_period_user"),
        CheckConstraint("hours >= 0", name="capacity_hours"),
    )
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    period_id: Mapped[UUID] = mapped_column(ForeignKey("planning_periods.id"))
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    hours: Mapped[Decimal] = mapped_column(Numeric(10, 2))


class MonthlyCapacity(Base):
    __tablename__ = "monthly_capacities"
    __table_args__ = (
        CheckConstraint("percentage >= 0 AND percentage <= 100", name="monthly_percentage_bounds"),
        CheckConstraint("EXTRACT(DAY FROM month) = 1", name="capacity_month_start"),
    )
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), primary_key=True)
    month: Mapped[date] = mapped_column(primary_key=True)
    percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2))


class WeeklyReview(Base):
    __tablename__ = "weekly_time_reviews"
    __table_args__ = (CheckConstraint("EXTRACT(ISODOW FROM week) = 1", name="review_week_monday"),)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), primary_key=True)
    week: Mapped[date] = mapped_column(primary_key=True)
    revision: Mapped[str] = mapped_column(String(64))
    reviewer_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    reviewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    comment: Mapped[str] = mapped_column(String(1000))
