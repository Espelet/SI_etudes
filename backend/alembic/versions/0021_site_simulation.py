"""Remove persisted central scenarios; site comparison is read-only."""

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from alembic import op

revision = "0021"
down_revision = "0020"


def upgrade() -> None:
    op.drop_table("central_scenarios")
    op.execute("DELETE FROM role_permissions WHERE permission_code='simulation.central'")
    op.execute("DELETE FROM permissions WHERE code='simulation.central'")


def downgrade() -> None:
    op.create_table(
        "central_scenarios",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("payload", JSONB(), nullable=False),
        sa.Column("comparison", JSONB(), nullable=False),
        sa.Column("created_by_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("validated_by_id", sa.Uuid(), sa.ForeignKey("users.id")),
        sa.Column("validated_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint("revision > 0", name="scenario_revision_positive"),
        sa.CheckConstraint("status IN ('BROUILLON','VALIDE')", name="scenario_status_valid"),
    )
    op.execute("INSERT INTO permissions VALUES ('simulation.central')")
    op.execute(
        "INSERT INTO role_permissions VALUES ('ADMIN','simulation.central'), "
        "('PILOTE_CENTRAL','simulation.central')"
    )
