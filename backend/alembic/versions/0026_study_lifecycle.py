"""Explicit validation and blocking; preserve existing plans and completions."""

import sqlalchemy as sa

from alembic import op

revision = "0026"
down_revision = "0025"


def upgrade() -> None:
    op.execute("""CREATE TEMP TABLE lifecycle_before ON COMMIT DROP AS
      SELECT id, status_id FROM studies""")
    op.add_column("studies", sa.Column("validated_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "studies", sa.Column("block_reason", sa.Text(), nullable=False, server_default="")
    )
    op.execute("""INSERT INTO study_statuses(id,code,label,sort_order,is_active)
      VALUES ('00000000-0000-4000-8000-000000000026','A_PLANIFIER','À planifier',15,true),
      ('00000000-0000-4000-8000-000000000027','A_REPLANIFIER','À replanifier',25,true)
      ON CONFLICT(code) DO NOTHING""")
    op.execute("UPDATE study_statuses SET label='Ouvert' WHERE code='OUVERTE'")
    op.execute("""UPDATE studies SET validated_at=updated_at
      WHERE planned_hours IS NOT NULL OR planned_end_date IS NOT NULL""")
    op.execute("""UPDATE studies SET block_reason='Blocage antérieur : motif à compléter'
      WHERE status_id IN (SELECT id FROM study_statuses WHERE code='BLOQUEE')""")
    op.execute("""UPDATE studies SET status_id=(SELECT id FROM study_statuses WHERE code=CASE
      WHEN validated_at IS NULL THEN 'OUVERTE'
      WHEN planned_hours IS NULL OR planned_end_date IS NULL THEN 'A_PLANIFIER'
      ELSE 'EN_COURS' END)
      WHERE status_id NOT IN
      (SELECT id FROM study_statuses WHERE code IN ('BLOQUEE','TERMINEE'))""")
    op.execute("""INSERT INTO audit_logs(id,actor_id,action,resource,resource_id,before,after)
      SELECT gen_random_uuid(),NULL,'lifecycle_migrated','studies',s.id,
      jsonb_build_object('status_id',b.status_id),
      jsonb_build_object('status_id',s.status_id,'validated_at',s.validated_at,
        'block_reason',s.block_reason,'migration','0026')
      FROM studies s JOIN lifecycle_before b ON s.id=b.id""")


def downgrade() -> None:
    op.execute("""UPDATE studies SET status_id=(SELECT id FROM study_statuses WHERE code='OUVERTE')
      WHERE status_id IN
      (SELECT id FROM study_statuses WHERE code IN ('A_PLANIFIER','A_REPLANIFIER'))""")
    op.execute("DELETE FROM study_statuses WHERE code IN ('A_PLANIFIER','A_REPLANIFIER')")
    op.execute("UPDATE study_statuses SET label='Ouverte' WHERE code='OUVERTE'")
    op.drop_column("studies", "block_reason")
    op.drop_column("studies", "validated_at")
