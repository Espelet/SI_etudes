"""Database reads and persistence operations for service availability, using the caller-owned
session.
"""

from sqlalchemy import Engine, text
from sqlalchemy.exc import SQLAlchemyError


class HealthRepository:
    def __init__(self, engine: Engine) -> None:
        self.engine = engine

    def is_available(self) -> bool:
        try:
            with self.engine.connect() as connection:
                return bool(connection.scalar(text("SELECT 1")) == 1)
        except SQLAlchemyError:
            return False
