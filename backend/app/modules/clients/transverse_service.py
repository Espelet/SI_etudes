"""Build the Super Client projection and recheck the scope of selected exports and reviews."""

from datetime import UTC, date, datetime
from uuid import UUID, uuid4

from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository
from app.modules.clients.repository import ClientRepository
from app.modules.clients.service import ClientService
from app.modules.clients.transverse_schemas import (
    ExternalSelection,
    ReviewRead,
    TransverseFilters,
    TransversePage,
    TransverseStudy,
)
from app.modules.exports.formatting import csv_bytes
from app.modules.users.repository import UserRepository

ACTIVE_STATUSES = frozenset({"OUVERTE", "A_PLANIFIER", "EN_COURS", "A_REPLANIFIER", "BLOQUEE"})


def followup_alerts(study: TransverseStudy, today: date) -> list[str]:
    alerts = []
    if study.communicated_end_date is None:
        alerts.append("Échéance non communiquée")
    else:
        if study.communicated_end_date < today:
            alerts.append("Échéance dépassée")
        if study.communicated_end_date > study.requested_end_date:
            alerts.append("Échéance au-delà du besoin")
    if study.status_code == "BLOQUEE":
        alerts.append("Étude bloquée")
    if study.status_code == "A_REPLANIFIER":
        alerts.append("Étude à replanifier")
    return alerts


class TransverseService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = ClientRepository(session)
        self.external = ClientService(session, actor)

    def authorize(self) -> None:
        self.actor.require("client.transverse")
        if self.actor.role_code != "SUPER_CLIENT":
            raise DomainError(403, "Choisissez le profil Super Client pour le suivi transversal")

    def rows(self) -> list[TransverseStudy]:
        self.authorize()
        result = []
        for study, organization in self.repo.transverse():
            external = self.external.read(study)
            if external.status_code not in ACTIVE_STATUSES:
                continue
            row = TransverseStudy(
                **external.model_dump(),
                organization_id=organization.id,
                organization=organization.label,
                alerts=[],
            )
            row.alerts = followup_alerts(row, date.today())
            result.append(row)
        return result

    def page(self, filters: TransverseFilters) -> TransversePage:
        rows = [
            row
            for row in self.rows()
            if (not filters.organizations or row.organization_id in filters.organizations)
            and (not filters.statuses or row.status_code in filters.statuses)
            and (not filters.parks or row.vehicle_park_id in filters.parks)
            and (not filters.natures or row.nature in filters.natures)
        ]
        # External commitment first; absent commitments last, requested date breaks ties.
        rows.sort(
            key=lambda row: (
                row.communicated_end_date or date.max,
                row.requested_end_date,
                row.reference,
                row.id,
            )
        )
        return TransversePage(
            total=len(rows), items=rows[filters.offset : filters.offset + filters.limit]
        )

    def get(self, study_id: UUID) -> TransverseStudy:
        row = next((row for row in self.rows() if row.id == study_id), None)
        if row is None:
            raise DomainError(404, "Étude introuvable dans le portefeuille externe actif")
        return row

    def selected(self, payload: ExternalSelection) -> list[TransverseStudy]:
        rows = {row.id: row for row in self.rows()}
        if any(study_id not in rows for study_id in payload.ids):
            raise DomainError(
                409,
                "La sélection a changé ou contient une étude hors périmètre. "
                "Actualisez le portefeuille.",
            )
        return [rows[study_id] for study_id in payload.ids]

    def export(self, payload: ExternalSelection) -> bytes:
        self.authorize()
        lock_and_authorize(UserRepository(self.session), self.actor, "client.export")
        rows = self.selected(payload)
        columns = [
            "organization",
            "reference",
            "title",
            "description",
            "vehicle_park",
            "nature",
            "priority",
            "status",
            "requested_end_date",
            "communicated_end_date",
            "budget_code",
            "beneficiary",
            "technical_contact",
            "alerts",
            "messages",
        ]
        content = csv_bytes(columns, [row.model_dump(mode="json") for row in rows])
        AuditRepository(self.session).add(
            self.actor.id,
            "external_portfolio_exported",
            "client-exports",
            uuid4(),
            None,
            {"study_ids": [str(row.id) for row in rows], "count": len(rows)},
        )
        self.session.commit()
        return content

    def review(self, payload: ExternalSelection) -> ReviewRead:
        self.authorize()
        if len(payload.ids) > 200:
            raise DomainError(422, "Une revue contient au maximum 200 études")
        return ReviewRead(generated_at=datetime.now(UTC), items=self.selected(payload))
