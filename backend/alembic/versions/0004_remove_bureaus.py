"""Remove the study-office reference level.

Sections are now attached directly to a site.  Existing section links are
preserved through the former bureau-to-site relation before that table is
removed.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("sections", sa.Column("site_id", sa.Uuid(), nullable=True))
    op.execute(
        "UPDATE sections AS section SET site_id = bureau.site_id "
        "FROM bureaus AS bureau WHERE section.bureau_id = bureau.id"
    )
    op.alter_column("sections", "site_id", nullable=False)
    op.create_foreign_key(
        "fk_sections_site", "sections", "sites", ["site_id"], ["id"], ondelete="RESTRICT"
    )
    op.drop_constraint("sections_bureau_id_fkey", "sections", type_="foreignkey")
    op.drop_column("sections", "bureau_id")
    op.drop_constraint("user_profiles_bureau_id_fkey", "user_profiles", type_="foreignkey")
    op.drop_column("user_profiles", "bureau_id")
    op.drop_table("bureaus")


def downgrade() -> None:
    op.create_table(
        "bureaus",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("code", sa.String(length=40), nullable=False),
        sa.Column("label", sa.String(length=160), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("site_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["site_id"], ["sites.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("code"),
    )
    op.execute(
        "INSERT INTO bureaus (id, code, label, is_active, site_id) "
        "SELECT id, 'B_' || id::text, label, is_active, id FROM sites"
    )
    op.add_column("sections", sa.Column("bureau_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        "sections_bureau_id_fkey", "sections", "bureaus", ["bureau_id"], ["id"], ondelete="RESTRICT"
    )
    op.execute("UPDATE sections SET bureau_id = site_id")
    op.alter_column("sections", "bureau_id", nullable=False)
    op.drop_constraint("fk_sections_site", "sections", type_="foreignkey")
    op.drop_column("sections", "site_id")
    op.add_column("user_profiles", sa.Column("bureau_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        "user_profiles_bureau_id_fkey",
        "user_profiles",
        "bureaus",
        ["bureau_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.execute("UPDATE user_profiles SET bureau_id = site_id WHERE site_id IS NOT NULL")
