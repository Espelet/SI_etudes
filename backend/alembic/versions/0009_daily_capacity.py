"""Daily capacity and weighted specialities, preserving existing assignments."""

import sqlalchemy as sa

from alembic import op

revision = "0009"
down_revision = "0008"


def upgrade() -> None:
    op.add_column(
        "user_profiles",
        sa.Column("daily_hours", sa.Numeric(4, 2), nullable=False, server_default="7.6"),
    )
    op.create_check_constraint(
        "daily_hours_bounds", "user_profiles", "daily_hours >= 0 AND daily_hours <= 24"
    )
    op.add_column(
        "user_skills", sa.Column("percentage", sa.Numeric(5, 2), nullable=False, server_default="0")
    )
    op.create_check_constraint(
        "skill_percentage_bounds", "user_skills", "percentage >= 0 AND percentage <= 100"
    )
    op.create_table(
        "monthly_capacities",
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id"), primary_key=True),
        sa.Column("month", sa.Date(), primary_key=True),
        sa.Column("percentage", sa.Numeric(5, 2), nullable=False),
        sa.CheckConstraint(
            "percentage >= 0 AND percentage <= 100", name="monthly_percentage_bounds"
        ),
        sa.CheckConstraint("EXTRACT(DAY FROM month) = 1", name="capacity_month_start"),
    )


def downgrade() -> None:
    op.drop_table("monthly_capacities")
    op.drop_constraint("skill_percentage_bounds", "user_skills", type_="check")
    op.drop_column("user_skills", "percentage")
    op.drop_constraint("daily_hours_bounds", "user_profiles", type_="check")
    op.drop_column("user_profiles", "daily_hours")
