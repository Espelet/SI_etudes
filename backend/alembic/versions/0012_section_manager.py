"""Restore section management with project-manager capabilities."""

from alembic import op

revision = "0012"
down_revision = "0011"


def upgrade() -> None:
    op.execute("INSERT INTO roles (code, label) VALUES ('CHEF_SECTION', 'Chef de section')")
    op.execute(
        "INSERT INTO role_permissions (role_code, permission_code) "
        "SELECT DISTINCT 'CHEF_SECTION', permission_code FROM role_permissions "
        "WHERE role_code IN ('PILOTE_LOCAL', 'RESPONSABLE_PROJET')"
    )


def downgrade() -> None:
    op.execute(
        "INSERT INTO audit_logs (id, actor_id, action, resource, resource_id, before, after) "
        "SELECT gen_random_uuid(), NULL, 'role_merged', 'users', user_id, "
        "jsonb_build_object('role_code', role_code), "
        "jsonb_build_object('role_code', 'PILOTE_LOCAL', 'migration', '0012-downgrade') "
        "FROM user_profiles WHERE role_code = 'CHEF_SECTION'"
    )
    op.execute(
        "UPDATE user_profiles SET role_code = 'PILOTE_LOCAL' WHERE role_code = 'CHEF_SECTION'"
    )
    op.execute("DELETE FROM role_permissions WHERE role_code = 'CHEF_SECTION'")
    op.execute("DELETE FROM roles WHERE code = 'CHEF_SECTION'")
