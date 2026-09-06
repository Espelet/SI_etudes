"""Explicit business nature, without guessing historical study classifications."""

import sqlalchemy as sa

from alembic import op

revision = "0019"
down_revision = "0018"


def upgrade() -> None:
    op.add_column("studies", sa.Column("nature", sa.String(23), nullable=True))
    op.create_check_constraint(
        "study_nature",
        "studies",
        "nature IN ('RAC', 'ETO', 'Ingénierie de production', "
        "'Innovation/MCO-T', 'Innovation/Hors MCO-T', 'Expertise technique')",
    )


def downgrade() -> None:
    op.drop_constraint("study_nature", "studies", type_="check")
    op.drop_column("studies", "nature")
