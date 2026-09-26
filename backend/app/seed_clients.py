"""Synthetic Client fixtures, only through the development administrator workflow."""

from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import Actor
from app.modules.administration.repository import AuditRepository
from app.modules.clients.models import ClientOrganization
from app.modules.clients.repository import ClientRepository
from app.modules.clients.schemas import ClientIntake
from app.modules.clients.service import ClientService
from app.modules.studies.nature import StudyNature
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import UserWrite
from app.modules.users.service import UserService

# Stable synthetic organizations; never interpret a free-text client label as an ACL.
DEMO_CLIENTS = (
    ("DEMO_CLIENT", "Atelier Mobilité Nord — fictif", "client-demo-a", "Camille Martin"),
    ("DEMO_CLIENT_B", "Centre Maintenance Ouest — fictif", "client-demo-b", "Dominique Bernard"),
    ("DEMO_CLIENT_C", "Service Véhicules Est — fictif", "client-demo-c", "Claire Dubois"),
    ("DEMO_CLIENT_D", "Atelier Automobile Sud — fictif", "client-demo-d", "Julien Moreau"),
    ("DEMO_CLIENT_E", "Plateforme Technique Centre — fictif", "client-demo-e", "Sophie Laurent"),
)


def provision_clients(session: Session, admin_id: UUID, issuer: str) -> int:
    users = UserRepository(session)
    admin = Actor(admin_id, users.permissions("ADMIN"), "ADMIN", "ADMIN", True)
    repo = ClientRepository(session)
    organizations: dict[str, ClientOrganization] = {}
    for code, label, subject, name in DEMO_CLIENTS:
        organization = session.scalar(
            select(ClientOrganization).where(ClientOrganization.code == code)
        )
        if organization is None:
            organization = ClientOrganization(code=code, label=label)
            session.add(organization)
            session.flush()
            AuditRepository(session).add(
                admin_id,
                "demo_client_created",
                "client-organizations",
                organization.id,
                None,
                {"code": code, "label": label},
            )
        elif organization.label != label:
            before: dict[str, object] = {"label": organization.label}
            organization.label = label
            AuditRepository(session).add(
                admin_id,
                "demo_client_renamed",
                "client-organizations",
                organization.id,
                before,
                {"label": label},
            )
        organizations[code] = organization
        if users.by_identity(issuer, subject) is None:
            UserService(session, admin, issuer).save(
                UserWrite(
                    subject=subject,
                    display_name=name,
                    email=f"{subject}@example.test",
                    role_code="CLIENT",
                    organization_id=organization.id,
                )
            )
    org = organizations["DEMO_CLIENT"]
    if users.by_identity(issuer, "client-demo-colleague") is None:
        UserService(session, admin, issuer).save(
            UserWrite(
                subject="client-demo-colleague",
                display_name="Claude Petit",
                email="client-demo-colleague@example.test",
                role_code="CLIENT",
                organization_id=org.id,
            )
        )
    if users.by_identity(issuer, "super-client-demo") is None:
        UserService(session, admin, issuer).save(
            UserWrite(
                subject="super-client-demo",
                display_name="Alexandre Leroy",
                email="super-client-demo@example.test",
                role_code="SUPER_CLIENT",
            )
        )
    session.commit()
    parks = repo.parks()
    if not parks or repo.studies(org.id):
        return 0
    actor = Actor(admin_id, users.permissions("CLIENT"), "CLIENT", "ADMIN", True)
    ClientService(session, actor).create(
        ClientIntake(
            nature=StudyNature.ETO,
            title="Réparation d’un sous-ensemble automobile — démonstration Client",
            description="Demande fictive : tester l’orientation et publier l’échéance.",
            vehicle_park_id=parks[0].id,
            priority_id=next(
                p.id for p in ClientService(session, actor).studies.priorities() if p.code == "P1"
            ),
            budget_code="DEMO-CLIENT",
            beneficiary="Atelier fictif",
            technical_contact="Camille Client",
            requested_end_date=date.today() + timedelta(days=180),
        )
    )
    return 1


def attach_working_studies(session: Session, admin_id: UUID) -> dict[str, int]:
    """Explicit, development-only redistribution of the synthetic working portfolio."""
    from app.core.security import lock_and_authorize
    from app.modules.clients.models import ClientCommunication
    from app.modules.studies.models import Study

    users = UserRepository(session)
    actor = Actor(admin_id, users.permissions("ADMIN"), "ADMIN", "ADMIN", True)
    lock_and_authorize(users, actor, "users.manage")
    organizations = list(
        session.scalars(
            select(ClientOrganization)
            .where(ClientOrganization.code.in_([item[0] for item in DEMO_CLIENTS]))
            .order_by(ClientOrganization.code)
        )
    )
    if len(organizations) != len(DEMO_CLIENTS) or not all(o.is_active for o in organizations):
        raise ValueError("Préparez les cinq organismes fictifs actifs avant le rattachement")
    allowed = {o.id for o in organizations}
    linked = published = 0
    for index, study in enumerate(
        session.scalars(
            select(Study)
            .where(Study.organization_id.is_(None) | Study.organization_id.in_(allowed))
            .order_by(Study.reference, Study.id)
        )
    ):
        organization = organizations[index % len(organizations)]
        if study.organization_id != organization.id or study.client != organization.label:
            before: dict[str, object] = {
                "organization_id": str(study.organization_id) if study.organization_id else None,
                "client": study.client,
            }
            study.organization_id = organization.id
            study.client = organization.label
            AuditRepository(session).add(
                admin_id,
                "demo_client_linked",
                "studies",
                study.id,
                before,
                {"organization_id": str(organization.id), "client": study.client},
            )
            linked += 1
        if study.communicated_end_date is None and study.validated_at and study.planned_end_date:
            study.communicated_end_date = study.planned_end_date
            session.add(
                ClientCommunication(
                    study_id=study.id,
                    author_id=admin_id,
                    comment=(
                        "Jeu de démonstration : échéance issue de la planification existante. "
                        "Le suivi sera actualisé après validation de toute nouvelle proposition."
                    ),
                )
            )
            AuditRepository(session).add(
                admin_id,
                "demo_client_published",
                "studies",
                study.id,
                {"communicated_end_date": None},
                {"communicated_end_date": study.planned_end_date.isoformat()},
            )
            published += 1
    session.commit()
    return {"linked": linked, "published": published}


def main() -> None:
    import argparse

    from app.core.config import Settings
    from app.db.session import build_engine

    parser = argparse.ArgumentParser(description="Préparer les clients fictifs du jeu de travail")
    parser.add_argument("--subject", default="11111111-1111-4111-8111-111111111111")
    parser.add_argument(
        "--attach-existing",
        action="store_true",
        help="Répartir les études non rattachées ou déjà fictives entre les cinq organismes",
    )
    args = parser.parse_args()
    settings = Settings()
    if not settings.role_testing_enabled:
        parser.error("Commande réservée au mode de test des profils")
    engine = build_engine(settings)
    try:
        with Session(engine, expire_on_commit=False) as session:
            users = UserRepository(session)
            admin = users.by_identity(settings.oidc_issuer, args.subject)
            if admin is None or not admin.is_active or users.profile(admin.id).role_code != "ADMIN":
                parser.error("Un administrateur actif est requis")
            created = provision_clients(session, admin.id, settings.oidc_issuer)
            result = attach_working_studies(session, admin.id) if args.attach_existing else {}
            print({"created": created, **result})
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
