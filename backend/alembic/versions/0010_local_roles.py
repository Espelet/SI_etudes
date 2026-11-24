"""Merge local management roles into PILOTE_LOCAL, preserving assignments."""

from alembic import op

revision = "0010"
down_revision = "0009"


def upgrade() -> None:
    op.execute("""
        INSERT INTO audit_logs (id, actor_id, action, resource, resource_id, before, after)
        SELECT gen_random_uuid(), NULL, 'role_merged', 'users', user_id,
               jsonb_build_object('role_code', role_code),
               jsonb_build_object('role_code', 'PILOTE_LOCAL', 'migration', '0010')
        FROM user_profiles WHERE role_code IN ('CHEF_BE', 'CHEF_SECTION')
    """)
    op.execute(
        "UPDATE user_profiles SET role_code = 'PILOTE_LOCAL' "
        "WHERE role_code IN ('CHEF_BE', 'CHEF_SECTION')"
    )
    op.execute("DELETE FROM role_permissions WHERE role_code IN ('CHEF_BE', 'CHEF_SECTION')")
    op.execute("DELETE FROM roles WHERE code IN ('CHEF_BE', 'CHEF_SECTION')")


def downgrade() -> None:
    op.execute(
        "INSERT INTO roles VALUES ('CHEF_BE', 'Chef de bureau d''études'), "
        "('CHEF_SECTION', 'Chef de section')"
    )
    for role in ("CHEF_BE", "CHEF_SECTION"):
        op.execute(
            f"INSERT INTO role_permissions SELECT '{role}', permission_code "
            "FROM role_permissions WHERE role_code = 'PILOTE_LOCAL'"
        )
    # Do not undo subsequent user decisions; old role values remain in the audit trail.
