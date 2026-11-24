"""Restrict operational planning tools to local management and ADMIN."""

from alembic import op

revision = "0017"
down_revision = "0016"


def upgrade() -> None:
    for permission in ("time_reviews.manage", "assignments.manage"):
        op.execute(f"INSERT INTO permissions VALUES ('{permission}')")
        op.execute(
            f"INSERT INTO role_permissions SELECT code, '{permission}' FROM roles "
            "WHERE code IN ('ADMIN','PILOTE_LOCAL','CHEF_SECTION')"
        )
    op.execute(
        "DELETE FROM role_permissions WHERE role_code='PILOTE_CENTRAL' "
        "AND permission_code='workforce.manage'"
    )


def downgrade() -> None:
    op.execute("INSERT INTO role_permissions VALUES ('PILOTE_CENTRAL','workforce.manage')")
    for permission in ("time_reviews.manage", "assignments.manage"):
        op.execute(f"DELETE FROM role_permissions WHERE permission_code='{permission}'")
        op.execute(f"DELETE FROM permissions WHERE code='{permission}'")
