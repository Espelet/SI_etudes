"""Allow the full Ingénierie de production nature label (24 characters)."""

import sqlalchemy as sa

from alembic import op

revision = "0024"
down_revision = "0023"


def upgrade() -> None:
    op.alter_column("studies", "nature", existing_type=sa.String(23), type_=sa.String(24))


def downgrade() -> None:
    # Never silently truncate classifications when reverting to the defective schema.
    op.execute("""DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM studies WHERE length(nature) > 23) THEN
        RAISE EXCEPTION 'Retirer les natures de plus de 23 caractères avant downgrade';
      END IF;
    END $$""")
    op.alter_column("studies", "nature", existing_type=sa.String(24), type_=sa.String(23))
