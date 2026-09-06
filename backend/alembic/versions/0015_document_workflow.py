"""Structured document content, frozen study context and validation history."""

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "0015"
down_revision = "0014"


def upgrade() -> None:
    op.add_column(
        "document_versions",
        sa.Column("status", sa.String(30), nullable=False, server_default="BROUILLON"),
    )
    op.add_column(
        "document_versions",
        sa.Column("content", postgresql.JSONB(), nullable=False, server_default="{}"),
    )
    op.add_column(
        "document_versions",
        sa.Column("study_snapshot", postgresql.JSONB(), nullable=False, server_default="{}"),
    )
    op.create_check_constraint(
        "document_status_valid",
        "document_versions",
        "status IN ('BROUILLON','SOUMIS_VALIDATION','VALIDE','REFUSE','DIFFUSE')",
    )
    op.create_table(
        "document_decisions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("step", sa.Integer(), nullable=False),
        sa.UniqueConstraint("version_id", "step", name="document_decision_step_unique"),
        sa.CheckConstraint("step > 0", name="document_decision_step_positive"),
        sa.Column("version_id", sa.Uuid(), sa.ForeignKey("document_versions.id"), nullable=False),
        sa.Column("actor_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("actor_name", sa.String(160), nullable=False),
        sa.Column("action", sa.String(30), nullable=False),
        sa.Column("previous_status", sa.String(30), nullable=False),
        sa.Column("next_status", sa.String(30), nullable=False),
        sa.Column("comment", sa.String(1000), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.execute("INSERT INTO permissions VALUES ('documents.validate')")
    op.execute(
        "INSERT INTO role_permissions SELECT code, 'documents.validate' FROM roles "
        "WHERE code IN ('CHEF_SECTION','PILOTE_LOCAL')"
    )
    op.execute(
        "INSERT INTO document_types (id,code,label,is_active) VALUES "
        "('807c1bfa-ae08-4c44-aa07-4169d57cc746','LISTE_OUTILLAGES','Liste d’outillages',true) "
        "ON CONFLICT (code) DO NOTHING"
    )


def downgrade() -> None:
    op.execute("DELETE FROM role_permissions WHERE permission_code='documents.validate'")
    op.execute("DELETE FROM permissions WHERE code='documents.validate'")
    # Preserve the reference and any reservations on downgrade.
    op.drop_table("document_decisions")
    op.drop_constraint("document_status_valid", "document_versions", type_="check")
    for column in ("study_snapshot", "content", "status"):
        op.drop_column("document_versions", column)
