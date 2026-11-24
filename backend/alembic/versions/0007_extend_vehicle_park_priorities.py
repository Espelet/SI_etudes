"""Add P3 to P6 vehicle-park priorities."""

from collections.abc import Sequence

from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    for value in ("P3", "P4", "P5", "P6"):
        op.execute(f"ALTER TYPE vehicle_park_priority ADD VALUE IF NOT EXISTS '{value}'")


def downgrade() -> None:
    # PostgreSQL cannot remove an enum value safely in place. Migration 0005
    # drops the complete type when rolling back beyond this feature.
    pass
