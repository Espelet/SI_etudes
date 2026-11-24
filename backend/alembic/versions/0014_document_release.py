"""Separate document consultation and reservation; preserve released numbers."""

import sqlalchemy as sa

from alembic import op

revision = "0014"
down_revision = "0013"


def upgrade() -> None:
    op.add_column("document_numbers", sa.Column("released_at", sa.DateTime(timezone=True)))
    op.add_column("document_numbers", sa.Column("release_reason", sa.String(1000)))
    op.execute("INSERT INTO permissions VALUES ('documents.read')")
    op.execute(
        "DELETE FROM role_permissions WHERE permission_code='documents.manage' "
        "AND role_code IN ('PILOTE_LOCAL','PILOTE_CENTRAL')"
    )
    op.execute(
        "INSERT INTO role_permissions SELECT code, 'documents.read' FROM roles "
        "WHERE code IN ('RESPONSABLE_PROJET','CHEF_SECTION','PILOTE_LOCAL')"
    )


def downgrade() -> None:
    op.execute("DELETE FROM role_permissions WHERE permission_code='documents.read'")
    op.execute("DELETE FROM permissions WHERE code='documents.read'")
    op.execute(
        "INSERT INTO role_permissions SELECT code, 'documents.manage' FROM roles "
        "WHERE code IN ('PILOTE_LOCAL','PILOTE_CENTRAL')"
    )
    op.drop_column("document_numbers", "release_reason")
    op.drop_column("document_numbers", "released_at")
