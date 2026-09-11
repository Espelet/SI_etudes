"""Study proposals and sequential decisions, preserving existing approved plans."""

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "0027"
down_revision = "0026"


def upgrade() -> None:
    op.add_column(
        "studies", sa.Column("planning_index", sa.Integer(), nullable=False, server_default="0")
    )
    op.add_column(
        "studies",
        sa.Column("replan_required", sa.Boolean(), nullable=False, server_default="false"),
    )
    op.add_column(
        "studies",
        sa.Column("workflow_history", postgresql.JSONB(), nullable=False, server_default="[]"),
    )
    op.execute("""UPDATE studies SET workflow_history=jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid(),'kind','legacy','stage','imported','at',now(),
      'comment','Plan antérieur conservé ; aucune validation nominative reconstituée',
      'index',0,'hours',planned_hours,'end',planned_end_date))
      WHERE planned_hours IS NOT NULL AND planned_end_date IS NOT NULL""")


def downgrade() -> None:
    op.drop_column("studies", "workflow_history")
    op.drop_column("studies", "replan_required")
    op.drop_column("studies", "planning_index")
