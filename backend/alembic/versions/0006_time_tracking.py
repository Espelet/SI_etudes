"""Add operational time tracking."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "activity_categories",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("code", sa.String(40), unique=True, nullable=False),
        sa.Column("label", sa.String(160), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
    )
    op.create_table(
        "time_entries",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
        ),
        sa.Column("entry_date", sa.Date(), nullable=False),
        sa.Column("hours", sa.Numeric(8, 2), nullable=False),
        sa.Column("study_id", sa.Uuid(), sa.ForeignKey("studies.id", ondelete="RESTRICT")),
        sa.Column(
            "category_id", sa.Uuid(), sa.ForeignKey("activity_categories.id", ondelete="RESTRICT")
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.UniqueConstraint("user_id", "entry_date", "study_id", "category_id"),
        sa.CheckConstraint("hours > 0 AND hours <= 24", name="time_entry_hours_range"),
        sa.CheckConstraint(
            "(study_id IS NULL) <> (category_id IS NULL)", name="time_entry_one_target"
        ),
    )
    op.bulk_insert(
        sa.table("permissions", sa.column("code", sa.String)), [{"code": "time_entries.manage"}]
    )
    op.bulk_insert(
        sa.table(
            "role_permissions",
            sa.column("role_code", sa.String),
            sa.column("permission_code", sa.String),
        ),
        [{"role_code": "RESPONSABLE_PROJET", "permission_code": "time_entries.manage"}],
    )
    op.bulk_insert(
        sa.table(
            "activity_categories",
            sa.column("id", sa.Uuid),
            sa.column("code", sa.String),
            sa.column("label", sa.String),
            sa.column("is_active", sa.Boolean),
        ),
        [
            {
                "id": "00000000-0000-4000-8000-000000000040",
                "code": "ASSISTANCE",
                "label": "Assistance technique",
                "is_active": True,
            },
            {
                "id": "00000000-0000-4000-8000-000000000041",
                "code": "GESTION",
                "label": "Gestion",
                "is_active": True,
            },
            {
                "id": "00000000-0000-4000-8000-000000000042",
                "code": "AUTRE",
                "label": "Autre",
                "is_active": True,
            },
            {
                "id": "00000000-0000-4000-8000-000000000043",
                "code": "ABSENCE",
                "label": "Absence",
                "is_active": True,
            },
        ],
    )


def downgrade() -> None:
    op.execute("DELETE FROM role_permissions WHERE permission_code = 'time_entries.manage'")
    op.execute("DELETE FROM permissions WHERE code = 'time_entries.manage'")
    op.drop_table("time_entries")
    op.drop_table("activity_categories")
