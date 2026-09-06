"""Separate functional administration from central steering."""

from alembic import op

revision = "0016"
down_revision = "0015"


def upgrade() -> None:
    op.execute("INSERT INTO roles (code,label) VALUES ('ADMIN','Administrateur')")
    op.execute(
        "INSERT INTO role_permissions SELECT 'ADMIN', permission_code "
        "FROM role_permissions WHERE role_code='PILOTE_CENTRAL'"
    )
    op.execute(
        "INSERT INTO audit_logs (id,actor_id,action,resource,resource_id,before,after) "
        "SELECT gen_random_uuid(),NULL,'role_separated','users',user_id, "
        "jsonb_build_object('role_code','PILOTE_CENTRAL'), "
        "jsonb_build_object('role_code','ADMIN','migration','0016') "
        "FROM user_profiles WHERE role_code='PILOTE_CENTRAL'"
    )
    op.execute("UPDATE user_profiles SET role_code='ADMIN' WHERE role_code='PILOTE_CENTRAL'")
    op.execute(
        "DELETE FROM role_permissions WHERE role_code='PILOTE_CENTRAL' "
        "AND permission_code IN ('users.read','users.manage','references.manage','audit.read')"
    )
    op.execute("INSERT INTO permissions VALUES ('steering.central')")
    op.execute(
        "INSERT INTO role_permissions VALUES ('PILOTE_CENTRAL','steering.central'), "
        "('ADMIN','steering.central')"
    )


def downgrade() -> None:
    op.execute(
        "INSERT INTO role_permissions SELECT 'PILOTE_CENTRAL',permission_code "
        "FROM role_permissions WHERE role_code='ADMIN' AND permission_code != 'steering.central' "
        "ON CONFLICT DO NOTHING"
    )
    op.execute(
        "INSERT INTO audit_logs (id,actor_id,action,resource,resource_id,before,after) "
        "SELECT gen_random_uuid(),NULL,'role_merged','users',user_id, "
        "jsonb_build_object('role_code','ADMIN'), "
        "jsonb_build_object('role_code','PILOTE_CENTRAL','migration','0016-downgrade') "
        "FROM user_profiles WHERE role_code='ADMIN'"
    )
    op.execute("UPDATE user_profiles SET role_code='PILOTE_CENTRAL' WHERE role_code='ADMIN'")
    op.execute(
        "DELETE FROM role_permissions WHERE role_code='ADMIN' OR permission_code='steering.central'"
    )
    op.execute("DELETE FROM permissions WHERE code='steering.central'")
    op.execute("DELETE FROM roles WHERE code='ADMIN'")
