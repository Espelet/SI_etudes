"""Scoped exports, independently from administrative screens."""

from alembic import op

revision = "0022"
down_revision = "0021"


def upgrade() -> None:
    op.execute("INSERT INTO permissions VALUES ('exports.read')")
    op.execute(
        "INSERT INTO role_permissions VALUES ('ADMIN', 'exports.read'), "
        "('PILOTE_LOCAL', 'exports.read'), ('PILOTE_CENTRAL', 'exports.read')"
    )


def downgrade() -> None:
    op.execute("DELETE FROM role_permissions WHERE permission_code='exports.read'")
    op.execute("DELETE FROM permissions WHERE code='exports.read'")
