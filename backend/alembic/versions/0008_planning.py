"""Local planning and capacity."""

import sqlalchemy as sa

from alembic import op

revision = "0008"
down_revision = "0007"


def upgrade() -> None:
    op.execute(
        "INSERT INTO study_statuses (id, code, label, sort_order, is_active) "
        "VALUES ('00000000-0000-4000-8000-000000000023', 'BLOQUEE', 'Bloquée', 25, true)"
    )
    op.create_table(
        "planning_periods",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("label", sa.String(160), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.CheckConstraint("end_date >= start_date", name="planning_dates"),
    )
    op.create_table(
        "capacities",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("period_id", sa.Uuid(), sa.ForeignKey("planning_periods.id"), nullable=False),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("hours", sa.Numeric(10, 2), nullable=False),
        sa.UniqueConstraint("period_id", "user_id", name="capacity_period_user"),
        sa.CheckConstraint("hours >= 0", name="capacity_hours"),
    )
    op.execute("INSERT INTO permissions (code) VALUES ('planning.manage')")
    for role in ("CHEF_SECTION", "CHEF_BE", "PILOTE_LOCAL", "PILOTE_CENTRAL"):
        op.execute(f"INSERT INTO role_permissions VALUES ('{role}', 'planning.manage')")


def downgrade() -> None:
    # Retain existing studies when returning to a schema without the blocked status.
    op.execute(
        "UPDATE studies SET status_id = '00000000-0000-4000-8000-000000000021' "
        "WHERE status_id = '00000000-0000-4000-8000-000000000023'"
    )
    op.execute("DELETE FROM study_statuses WHERE code = 'BLOQUEE'")
    op.execute("DELETE FROM role_permissions WHERE permission_code = 'planning.manage'")
    op.execute("DELETE FROM permissions WHERE code = 'planning.manage'")
    op.drop_table("capacities")
    op.drop_table("planning_periods")
