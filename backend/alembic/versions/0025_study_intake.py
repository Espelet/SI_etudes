"""Unassigned studies and monthly reference counters."""

import sqlalchemy as sa

from alembic import op

revision = "0025"
down_revision = "0024"


def upgrade() -> None:
    op.alter_column("studies", "section_id", existing_type=sa.Uuid(), nullable=True)
    op.create_table(
        "study_reference_counters",
        sa.Column("month", sa.String(7), primary_key=True),
        sa.Column("value", sa.Integer(), nullable=False),
    )
    op.execute("""INSERT INTO study_reference_counters(month, value)
        SELECT left(reference, 7), max(right(reference, 4)::integer)
        FROM studies WHERE reference ~ '^[0-9]{4}-[0-9]{2}-[0-9]{4}$'
        GROUP BY left(reference, 7)""")


def downgrade() -> None:
    op.alter_column("studies", "section_id", existing_type=sa.Uuid(), nullable=False)
    op.drop_table("study_reference_counters")
