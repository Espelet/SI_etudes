"""Read-only cross-organization external portfolio."""

from alembic import op

revision = "0030"
down_revision = "0029"


def upgrade() -> None:
    op.execute("INSERT INTO roles(code,label) VALUES ('SUPER_CLIENT','Super Client')")
    op.execute("INSERT INTO permissions(code) VALUES ('client.transverse'),('client.export')")
    op.execute(
        "INSERT INTO role_permissions(role_code,permission_code) VALUES "
        "('SUPER_CLIENT','users.self'),('SUPER_CLIENT','client.transverse'),"
        "('SUPER_CLIENT','client.export'),('ADMIN','client.transverse'),('ADMIN','client.export')"
    )


def downgrade() -> None:
    op.execute(
        "DO $$ BEGIN IF EXISTS (SELECT 1 FROM user_profiles WHERE role_code='SUPER_CLIENT') "
        "THEN RAISE EXCEPTION 'Réaffecter les comptes Super Client avant downgrade'; END IF; END $$"
    )
    op.execute(
        "DELETE FROM role_permissions WHERE role_code='SUPER_CLIENT' "
        "OR permission_code IN ('client.transverse','client.export')"
    )
    op.execute("DELETE FROM permissions WHERE code IN ('client.transverse','client.export')")
    op.execute("DELETE FROM roles WHERE code='SUPER_CLIENT'")
