"""Database reads and persistence operations for client organizations and external studies, using
the caller-owned session.
"""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.clients.models import ClientCommunication, ClientOrganization
from app.modules.studies.models import Study
from app.modules.vehicle_parks.models import VehiclePark


class ClientRepository:
    def __init__(self, session: Session):
        self.session = session

    def organization(self, organization_id: UUID | None) -> ClientOrganization | None:
        return self.session.get(ClientOrganization, organization_id) if organization_id else None

    def demo_organization(self) -> ClientOrganization | None:
        return self.session.scalar(
            select(ClientOrganization).where(ClientOrganization.code == "DEMO_CLIENT")
        )

    def studies(self, organization_id: UUID) -> list[Study]:
        return list(
            self.session.scalars(select(Study).where(Study.organization_id == organization_id))
        )

    def intake(self) -> list[Study]:
        return list(
            self.session.scalars(
                select(Study)
                .where(Study.organization_id.is_not(None), Study.site_id.is_(None))
                .order_by(Study.created_at, Study.id)
            )
        )

    def messages(self, study_id: UUID) -> list[ClientCommunication]:
        return list(
            self.session.scalars(
                select(ClientCommunication)
                .where(ClientCommunication.study_id == study_id)
                .order_by(ClientCommunication.published_at, ClientCommunication.id)
            )
        )

    def parks(self) -> list[VehiclePark]:
        return list(
            self.session.scalars(
                select(VehiclePark).where(VehiclePark.is_active).order_by(VehiclePark.label)
            )
        )

    def add(self, study: Study) -> None:
        self.session.add(study)
        self.session.flush()

    def transverse(self) -> list[tuple[Study, ClientOrganization]]:
        return list(
            self.session.execute(
                select(Study, ClientOrganization)
                .join(ClientOrganization, Study.organization_id == ClientOrganization.id)
                .where(ClientOrganization.is_active)
                .order_by(Study.id)
            ).tuples()
        )
