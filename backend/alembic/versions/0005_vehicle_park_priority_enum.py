"""Store vehicle-park priority as a code-level enum."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

priority_enum = postgresql.ENUM(
    "P0", "P1", "P2", "P3", "P4", "P5", "P6", name="vehicle_park_priority"
)


def upgrade() -> None:
    priority_enum.create(op.get_bind(), checkfirst=True)
    op.add_column("vehicle_parks", sa.Column("priority", priority_enum, nullable=True))
    op.execute(
        "UPDATE vehicle_parks AS park SET priority = "
        "CASE UPPER(reference.code) "
        "WHEN 'P0' THEN 'P0'::vehicle_park_priority "
        "WHEN 'P2' THEN 'P2'::vehicle_park_priority "
        "ELSE 'P1'::vehicle_park_priority END "
        "FROM vehicle_park_priorities AS reference WHERE park.priority_id = reference.id"
    )
    op.alter_column("vehicle_parks", "priority", nullable=False)
    op.drop_constraint("vehicle_parks_priority_id_fkey", "vehicle_parks", type_="foreignkey")
    op.drop_column("vehicle_parks", "priority_id")
    op.drop_table("vehicle_park_priorities")


def downgrade() -> None:
    op.create_table(
        "vehicle_park_priorities",
        sa.Column("rank", sa.Integer(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("code", sa.String(length=40), nullable=False),
        sa.Column("label", sa.String(length=160), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.CheckConstraint("rank >= 0", name="priority_rank_nonnegative"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.bulk_insert(
        sa.table(
            "vehicle_park_priorities",
            sa.column("id", sa.Uuid),
            sa.column("code", sa.String),
            sa.column("label", sa.String),
            sa.column("rank", sa.Integer),
            sa.column("is_active", sa.Boolean),
        ),
        [
            {
                "id": "00000000-0000-4000-8000-000000000030",
                "code": "P0",
                "label": "P0",
                "rank": 30,
                "is_active": True,
            },
            {
                "id": "00000000-0000-4000-8000-000000000031",
                "code": "P1",
                "label": "P1",
                "rank": 20,
                "is_active": True,
            },
            {
                "id": "00000000-0000-4000-8000-000000000032",
                "code": "P2",
                "label": "P2",
                "rank": 10,
                "is_active": True,
            },
        ],
    )
    op.add_column("vehicle_parks", sa.Column("priority_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        "vehicle_parks_priority_id_fkey",
        "vehicle_parks",
        "vehicle_park_priorities",
        ["priority_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.execute(
        "UPDATE vehicle_parks SET priority_id = "
        "CASE priority::text "
        "WHEN 'P0' THEN '00000000-0000-4000-8000-000000000030'::uuid "
        "WHEN 'P2' THEN '00000000-0000-4000-8000-000000000032'::uuid "
        "ELSE '00000000-0000-4000-8000-000000000031'::uuid END"
    )
    op.alter_column("vehicle_parks", "priority_id", nullable=False)
    op.drop_column("vehicle_parks", "priority")
    priority_enum.drop(op.get_bind(), checkfirst=True)
