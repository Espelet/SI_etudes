"""SQLAlchemy persistence mappings for vehicle parks and their priority; schema changes belong in
Alembic migrations.
"""

from enum import StrEnum

from sqlalchemy import Enum as SqlEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.modules.sites.models import ReferenceColumns


class VehicleParkPriority(StrEnum):
    """Priorités disponibles pour les parcs.

    Ajouter ou retirer une priorité ici, puis générer une migration Alembic.
    """

    P0 = "P0"
    P1 = "P1"
    P2 = "P2"
    P3 = "P3"
    P4 = "P4"
    P5 = "P5"
    P6 = "P6"


class VehiclePark(ReferenceColumns, Base):
    __tablename__ = "vehicle_parks"

    priority: Mapped[VehicleParkPriority] = mapped_column(
        SqlEnum(VehicleParkPriority, name="vehicle_park_priority"), nullable=False
    )
