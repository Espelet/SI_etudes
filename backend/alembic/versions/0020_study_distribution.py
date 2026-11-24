"""Local management of study specialty distribution."""

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from alembic import op

revision = "0020"
down_revision = "0019"


def upgrade() -> None:
    op.add_column(
        "studies", sa.Column("skill_distribution", JSONB(), nullable=False, server_default="[]")
    )
    op.execute("INSERT INTO permissions VALUES ('studies.distribute')")
    op.execute(
        "INSERT INTO role_permissions VALUES ('ADMIN','studies.distribute'), "
        "('PILOTE_LOCAL','studies.distribute'), ('CHEF_SECTION','studies.distribute')"
    )


def downgrade() -> None:
    op.execute("DELETE FROM role_permissions WHERE permission_code='studies.distribute'")
    op.execute("DELETE FROM permissions WHERE code='studies.distribute'")
    op.drop_column("studies", "skill_distribution")
