"""Données synthétiques pour le compte administrateur en développement."""

import argparse
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401
from app.core.config import Settings
from app.db.session import build_engine
from app.modules.administration.repository import AuditRepository
from app.modules.sites.models import Section, Site
from app.modules.studies.models import Study, StudyAssignment, StudyPriority, StudyStatus
from app.modules.studies.nature import StudyNature
from app.modules.time_tracking.models import TimeEntry
from app.modules.users.models import User, UserProfile
from app.modules.users.repository import UserRepository
from app.modules.vehicle_parks.models import VehiclePark, VehicleParkPriority


def provision(session: Session, settings: Settings, subject: str) -> int:
    if not settings.role_testing_enabled:
        raise ValueError("Le provisionnement exige ROLE_TESTING_ENABLED=true")
    users = UserRepository(session)
    users.lock_writes()
    admin = users.by_identity(settings.oidc_issuer, subject)
    if admin is None or not admin.is_active or users.profile(admin.id).role_code != "ADMIN":
        raise ValueError("Administrateur actif introuvable pour cet issuer et ce subject")
    site = session.scalar(select(Site).where(Site.code == "DEMO_SITE"))
    if site is None:
        site = Site(code="DEMO_SITE", label="Site de démonstration")
        session.add(site)
        session.flush()
    section = session.scalar(select(Section).where(Section.code == "DEMO_SECTION"))
    if section is None:
        section = Section(code="DEMO_SECTION", label="Section de démonstration", site_id=site.id)
        session.add(section)
        session.flush()
    park = session.scalar(select(VehiclePark).where(VehiclePark.code == "DEMO_PARC"))
    if park is None:
        park = VehiclePark(
            code="DEMO_PARC", label="Parc synthétique", priority=VehicleParkPriority.P1
        )
        session.add(park)
        session.flush()
    priority = session.scalar(select(StudyPriority).where(StudyPriority.code == "P1"))
    statuses = {s.code: s.id for s in session.scalars(select(StudyStatus))}
    if priority is None or not {"EN_COURS", "TERMINEE", "OUVERTE", "BLOQUEE"} <= statuses.keys():
        raise ValueError("Appliquez les migrations avant de provisionner la démonstration")
    today = date.today()
    # Synthetic candidates have no credentials and cannot sign in through Keycloak.
    for index, hours in ((1, Decimal("7.6")), (2, Decimal("3.8"))):
        candidate_subject = f"demo-candidate-{admin.id}-{index}"
        if users.by_identity(settings.oidc_issuer, candidate_subject) is None:
            candidate = User(
                issuer=settings.oidc_issuer,
                subject=candidate_subject,
                display_name=f"[DÉMO] Responsable {index}",
                email=f"demo-rp-{index}@example.test",
            )
            session.add(candidate)
            session.flush()
            session.add(
                UserProfile(
                    user_id=candidate.id,
                    role_code="RESPONSABLE_PROJET",
                    site_id=site.id,
                    section_id=section.id,
                    daily_hours=hours,
                )
            )
            AuditRepository(session).add(
                admin.id,
                "demo_created",
                "users",
                candidate.id,
                None,
                {"display_name": candidate.display_name, "role_code": "RESPONSABLE_PROJET"},
            )
    count = 0
    scenarios = [
        ("NORMALE", "Étude de conception", Decimal("40"), Decimal("4"), 20, "EN_COURS"),
        (
            "DEPASSEMENT",
            "Étude avec dépassement de charge",
            Decimal("2"),
            Decimal("3"),
            10,
            "EN_COURS",
        ),
        ("RETARD", "Étude à replanifier", Decimal("20"), Decimal("2"), -2, "EN_COURS"),
        ("ESTIMATION", "Étude à estimer", None, Decimal("0"), 30, "EN_COURS"),
        ("TERMINEE", "Étude terminée", Decimal("8"), Decimal("8"), -1, "TERMINEE"),
        ("NOUVELLE", "Nouvelle étude à intégrer", Decimal("16"), Decimal("0"), 30, "OUVERTE"),
        ("BLOQUEE", "Étude en attente de réponse", Decimal("12"), Decimal("0"), 15, "BLOQUEE"),
    ]
    for code, title, planned, consumed, days, status in scenarios:
        reference = f"DEMO-{admin.id}-{code}"
        if session.scalar(select(Study.id).where(Study.reference == reference)):
            continue
        study = Study(
            reference=reference,
            title=f"[DÉMO] {title}",
            description="Besoin fictif pour la recette du SI Études.",
            nature=StudyNature.ETO,
            vehicle_park_id=park.id,
            client="Client fictif",
            beneficiary="Bénéficiaire fictif",
            technical_contact="Contact fictif",
            prescriber="Prescripteur fictif",
            budget_code="DEMO",
            priority_id=priority.id,
            planned_hours=planned,
            consumed_hours=consumed,
            start_date=today - timedelta(days=30),
            requested_end_date=today + timedelta(days=days),
            planned_end_date=today + timedelta(days=days),
            status_id=statuses[status],
            site_id=site.id,
            section_id=section.id,
            created_by_id=admin.id,
        )
        session.add(study)
        session.flush()
        session.add(
            StudyAssignment(study_id=study.id, responsible_id=admin.id, assigned_by_id=admin.id)
        )
        if consumed:
            session.add(
                TimeEntry(
                    user_id=admin.id,
                    study_id=study.id,
                    entry_date=today - timedelta(days=1),
                    hours=consumed,
                )
            )
        AuditRepository(session).add(
            admin.id,
            "demo_created",
            "studies",
            study.id,
            None,
            {"reference": reference, "title": study.title},
        )
        count += 1
    session.commit()
    from app.seed_clients import provision_clients

    return count + provision_clients(session, admin.id, settings.oidc_issuer)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--subject", default="11111111-1111-4111-8111-111111111111")
    args = parser.parse_args()
    settings = Settings()
    engine = build_engine(settings)
    try:
        with Session(engine) as session:
            print(f"{provision(session, settings, args.subject)} études de démonstration créées.")
    except ValueError as error:
        parser.exit(1, f"{error}\n")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
