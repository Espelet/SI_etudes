"""Shared SQLAlchemy declarative metadata used by domain mappings and Alembic."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass
