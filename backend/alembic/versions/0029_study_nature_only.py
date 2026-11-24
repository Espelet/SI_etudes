"""Use study nature as the sole classification, preserving legacy flags in audit."""

import sqlalchemy as sa

from alembic import op

revision = "0029"
down_revision = "0028"


def upgrade() -> None:
    # Keep the old facts in audit; do not guess an innovation subtype or overwrite nature.
    op.execute("""
        INSERT INTO audit_logs
            (id, actor_id, action, resource, resource_id, before, after, created_at)
        SELECT gen_random_uuid(), NULL, 'study_classification_retired', 'studies', id,
            jsonb_build_object('is_rac', is_rac, 'is_innovation', is_innovation),
            jsonb_build_object('nature', nature), now()
        FROM studies
    """)
    op.drop_column("studies", "is_rac")
    op.drop_column("studies", "is_innovation")


def downgrade() -> None:
    op.add_column(
        "studies", sa.Column("is_rac", sa.Boolean(), nullable=False, server_default=sa.false())
    )
    op.add_column(
        "studies",
        sa.Column("is_innovation", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.execute("""
        UPDATE studies SET is_rac = (nature = 'RAC'),
            is_innovation = (nature IN ('Innovation/MCO-T', 'Innovation/Hors MCO-T'))
        WHERE nature IS NOT NULL
    """)
    op.execute("""
        UPDATE studies s SET
            is_rac = (a.before->>'is_rac')::boolean,
            is_innovation = (a.before->>'is_innovation')::boolean
        FROM (
            SELECT DISTINCT ON (resource_id) resource_id, before
            FROM audit_logs WHERE action = 'study_classification_retired'
            ORDER BY resource_id, created_at DESC
        ) a WHERE s.id = a.resource_id
    """)
    op.alter_column("studies", "is_rac", server_default=None)
    op.alter_column("studies", "is_innovation", server_default=None)
