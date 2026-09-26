"""Client organizations, unqualified intake and approved external communications."""

import sqlalchemy as sa

from alembic import op

revision = "0028"
down_revision = "0027"


def upgrade() -> None:
    op.create_table(
        "client_organizations",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("code", sa.String(40), nullable=False, unique=True),
        sa.Column("label", sa.String(160), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
    )
    for table in ("user_profiles", "studies"):
        op.add_column(table, sa.Column("organization_id", sa.Uuid(), nullable=True))
        op.create_foreign_key(
            f"fk_{table}_organization",
            table,
            "client_organizations",
            ["organization_id"],
            ["id"],
            ondelete="RESTRICT",
        )
        op.create_index(f"ix_{table}_organization_id", table, ["organization_id"])
    op.alter_column("studies", "site_id", nullable=True)
    op.alter_column("studies", "priority_id", nullable=True)
    op.add_column("studies", sa.Column("communicated_end_date", sa.Date(), nullable=True))
    op.create_table(
        "client_communications",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "study_id", sa.Uuid(), sa.ForeignKey("studies.id", ondelete="RESTRICT"), nullable=False
        ),
        sa.Column(
            "author_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
        ),
        sa.Column("comment", sa.Text(), nullable=False),
        sa.Column(
            "published_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
    )
    op.execute("INSERT INTO roles(code,label) VALUES ('CLIENT','Client')")
    op.execute("INSERT INTO permissions(code) VALUES ('client.portal')")
    op.execute(
        "INSERT INTO role_permissions(role_code,permission_code) VALUES "
        "('CLIENT','users.self'),('CLIENT','client.portal'),('ADMIN','client.portal')"
    )


def downgrade() -> None:
    # Refuse a lossy return to a mandatory site/priority schema.
    op.execute(
        "DO $$ BEGIN IF EXISTS(SELECT 1 FROM studies WHERE site_id IS NULL OR priority_id IS NULL) "
        "THEN RAISE EXCEPTION 'Orienter et qualifier les études avant downgrade'; END IF; END $$"
    )
    op.execute(
        "DELETE FROM role_permissions WHERE role_code='CLIENT' OR permission_code='client.portal'"
    )
    op.execute("DELETE FROM permissions WHERE code='client.portal'")
    op.execute("DELETE FROM roles WHERE code='CLIENT'")
    op.drop_table("client_communications")
    op.drop_column("studies", "communicated_end_date")
    for table in ("user_profiles", "studies"):
        op.drop_index(f"ix_{table}_organization_id", table_name=table)
        op.drop_constraint(f"fk_{table}_organization", table, type_="foreignkey")
        op.drop_column(table, "organization_id")
    op.drop_table("client_organizations")
    op.alter_column("studies", "site_id", nullable=False)
    op.alter_column("studies", "priority_id", nullable=False)
