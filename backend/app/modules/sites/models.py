"""SQLAlchemy persistence mappings for sites and sections; schema changes belong in Alembic
migrations.
"""

from uuid import UUID, uuid4

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ReferenceColumns:
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    code: Mapped[str] = mapped_column(String(40), unique=True)
    label: Mapped[str] = mapped_column(String(160))
    is_active: Mapped[bool] = mapped_column(default=True)


class Site(ReferenceColumns, Base):
    __tablename__ = "sites"


class Section(ReferenceColumns, Base):
    __tablename__ = "sections"
    site_id: Mapped[UUID] = mapped_column(ForeignKey("sites.id", ondelete="RESTRICT"))
