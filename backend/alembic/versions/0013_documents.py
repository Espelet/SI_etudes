"""Document reservations and immutable versions; separate workforce permissions."""

from uuid import uuid4

import sqlalchemy as sa

from alembic import op

revision = "0013"
down_revision = "0012"


def upgrade() -> None:
    op.create_table(
        "document_types",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("code", sa.String(40), unique=True, nullable=False),
        sa.Column("label", sa.String(160), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
    )
    op.create_table(
        "document_numbers",
        sa.Column("id", sa.Integer(), sa.Identity(), primary_key=True),
        sa.Column("reserved_by_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "reserved_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_table(
        "study_documents",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("study_id", sa.Uuid(), sa.ForeignKey("studies.id"), nullable=False),
        sa.Column("type_id", sa.Uuid(), sa.ForeignKey("document_types.id"), nullable=False),
        sa.Column(
            "number_id",
            sa.Integer(),
            sa.ForeignKey("document_numbers.id"),
            unique=True,
            nullable=False,
        ),
    )
    op.create_table(
        "document_versions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("document_id", sa.Uuid(), sa.ForeignKey("study_documents.id"), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(240), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("change_reason", sa.String(1000), nullable=False),
        sa.Column("created_by_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint("document_id", "version", name="document_version_unique"),
        sa.CheckConstraint("version > 0", name="document_version_positive"),
    )
    table = sa.table(
        "document_types",
        sa.column("id", sa.Uuid()),
        sa.column("code", sa.String()),
        sa.column("label", sa.String()),
        sa.column("is_active", sa.Boolean()),
    )
    op.bulk_insert(
        table,
        [
            {"id": uuid4(), "code": code, "label": label, "is_active": True}
            for code, label in (
                ("PLAN_DEFINITION", "Plan de définition"),
                ("GAMME", "Gamme opératoire"),
                ("PLAN_CONTROLE", "Plan de contrôle"),
                ("DRC", "Dossier de réparation et de contrôle"),
                ("RAC", "Document RAC"),
            )
        ],
    )
    op.execute("INSERT INTO permissions VALUES ('documents.manage'), ('workforce.manage')")
    op.execute(
        "INSERT INTO role_permissions SELECT code, 'documents.manage' FROM roles "
        "WHERE code IN ('RESPONSABLE_PROJET','CHEF_SECTION','PILOTE_LOCAL','PILOTE_CENTRAL')"
    )
    op.execute(
        "INSERT INTO role_permissions SELECT code, 'workforce.manage' FROM roles "
        "WHERE code IN ('PILOTE_LOCAL','PILOTE_CENTRAL')"
    )


def downgrade() -> None:
    op.execute(
        "DELETE FROM role_permissions "
        "WHERE permission_code IN ('documents.manage','workforce.manage')"
    )
    op.execute("DELETE FROM permissions WHERE code IN ('documents.manage','workforce.manage')")
    for table in ("document_versions", "study_documents", "document_numbers", "document_types"):
        op.drop_table(table)
