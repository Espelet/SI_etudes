"""Weekly local review of project managers' time entries."""

import sqlalchemy as sa

from alembic import op

revision = "0011"
down_revision = "0010"


def upgrade() -> None:
    op.create_table(
        "weekly_time_reviews",
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id"), primary_key=True),
        sa.Column("week", sa.Date(), primary_key=True),
        sa.Column("revision", sa.String(64), nullable=False),
        sa.Column("reviewer_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("comment", sa.String(1000), nullable=False),
        sa.CheckConstraint("EXTRACT(ISODOW FROM week) = 1", name="review_week_monday"),
    )


def downgrade() -> None:
    op.drop_table("weekly_time_reviews")
