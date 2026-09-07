"""Replace development business data with a synthetic automotive portfolio."""

import argparse
import json
import random
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401
from app.core.config import Settings
from app.db.base import Base
from app.db.session import build_engine
from app.modules.administration.repository import AuditRepository
from app.modules.documents.models import DocumentType
from app.modules.planning.models import MonthlyCapacity
from app.modules.sites.models import Section, Site
from app.modules.studies.models import (
    Study,
    StudyAssignment,
    StudyPriority,
    StudyRequiredSkill,
    StudyStatus,
)
from app.modules.studies.nature import StudyNature
from app.modules.time_tracking.models import ActivityCategory, TimeEntry
from app.modules.users.models import Skill, User, UserProfile, UserSkill
from app.modules.users.repository import UserRepository
from app.modules.vehicle_parks.models import VehiclePark, VehicleParkPriority

SPECIALITIES = [
    "Mécanique",
    "Hydraulique",
    "Carrosserie",
    "Soudure",
    "Électronique",
    "Électromécanique",
    "Optique",
    "I3D",
    "Structures",
]
PAIRS = [(0, 1), (2, 3), (4, 5), (6, 7), (8, 0)]
SUBJECTS = [
    [
        "réfection du bloc de freinage",
        "remise en état de la crémaillère de direction",
        "réparation de la pompe de lubrification",
        "rénovation du circuit de refroidissement",
        "contrôle du carter de boîte de vitesses",
        "reconditionnement du maître-cylindre",
    ],
    [
        "réparation du berceau avant",
        "reprise des soudures de traverse",
        "remise en état du passage de roue",
        "réparation des ancrages de pare-chocs",
        "redressage du support de radiateur",
        "rénovation du panneau de porte",
    ],
    [
        "diagnostic du calculateur moteur",
        "réparation du faisceau de démarrage",
        "reconditionnement de l’alternateur",
        "réparation du moteur de lève-vitre",
        "contrôle du module ABS",
        "rénovation de la commande de ventilation",
    ],
    [
        "réparation du support de projecteur",
        "contrôle optique du réflecteur",
        "fabrication additive d’un guide de lumière",
        "reconstruction du boîtier de caméra",
        "rénovation du logement de capteur",
        "contrôle du diffuseur de feu arrière",
    ],
    [
        "réparation de la traverse de caisse",
        "vérification des ancrages moteur",
        "rénovation du support de suspension",
        "réparation du longeron avant",
        "renforcement du support de levage",
        "contrôle des assemblages de châssis",
    ],
]
TOOLS = [
    "banc de contrôle",
    "gabarit de positionnement",
    "extracteur dédié",
    "montage de soudage",
    "support de métrologie",
    "outillage de démontage",
]
NAMES = [
    "Julien Martin",
    "Camille Bernard",
    "Thomas Dubois",
    "Julie Petit",
    "Nicolas Laurent",
    "Claire Moreau",
    "Antoine Simon",
    "Émilie Michel",
    "Lucas Lefebvre",
    "Sophie Leroy",
    "Alexandre Roux",
    "Laura David",
    "Hugo Bertrand",
    "Manon Morel",
    "Paul Fournier",
    "Chloé Girard",
    "Maxime André",
    "Sarah Mercier",
    "Louis Dupont",
    "Emma Lambert",
    "Arthur Bonnet",
    "Lucie François",
    "Mathieu Legrand",
    "Alice Garnier",
    "Pierre Faure",
    "Marie Rousseau",
    "Gabriel Vincent",
    "Léa Muller",
    "Baptiste Lefèvre",
    "Inès Fontaine",
]
PARKS = ["Renault Clio", "Peugeot 208", "Citroën C3", "Renault Mégane", "Peugeot 308"]


def month_offset(today: date, offset: int) -> date:
    index = today.year * 12 + today.month - 1 + offset
    return date(index // 12, index % 12 + 1, 1)


def provision(
    session: Session, settings: Settings, today: date, replace: bool
) -> dict[str, object]:
    if not settings.role_testing_enabled:
        raise ValueError("Ce jeu exige ROLE_TESTING_ENABLED=true")
    UserRepository(session).lock_writes()
    sites = list(session.scalars(select(Site).order_by(Site.code)))
    admins = list(
        session.scalars(
            select(User)
            .join(UserProfile)
            .where(UserProfile.role_code == "ADMIN", User.is_active.is_(True))
        )
    )
    if not sites or not admins:
        raise ValueError("Au moins un site et un administrateur actif sont nécessaires")
    if len(sites) > 30 or any(not site.is_active for site in sites):
        raise ValueError(
            "Le jeu exige 1 à 30 sites actifs pour répartir les personnes sans modifier les sites"
        )
    priorities = list(session.scalars(select(StudyPriority).order_by(StudyPriority.rank)))
    statuses = {s.code: s.id for s in session.scalars(select(StudyStatus))}
    if not priorities or not {"EN_COURS", "TERMINEE", "OUVERTE", "BLOQUEE"} <= statuses.keys():
        raise ValueError("Référentiels techniques manquants : appliquer les migrations")
    inventory = {
        name: session.scalar(select(func.count()).select_from(table))
        for name, table in Base.metadata.tables.items()
    }
    if not replace:
        return {
            "preview": True,
            "sites_preserved": len(sites),
            "admins_preserved": len(admins),
            "planned_studies": 360,
            "planned_people": 30,
            "existing": inventory,
        }
    # Explicit allowlist and dependency order; never drop schemas or reset migrations.
    for name in [
        "document_decisions",
        "document_versions",
        "study_documents",
        "document_numbers",
        "document_types",
        "weekly_time_reviews",
        "time_entries",
        "study_assignments",
        "study_required_skills",
        "studies",
        "capacities",
        "monthly_capacities",
        "planning_periods",
        "user_skills",
        "audit_logs",
    ]:
        session.execute(delete(Base.metadata.tables[name]))
    admin_ids = [u.id for u in admins]
    session.execute(delete(UserProfile).where(UserProfile.user_id.not_in(admin_ids)))
    session.execute(delete(User).where(User.id.not_in(admin_ids)))
    for admin in admins:
        profile = session.get(UserProfile, admin.id)
        assert profile is not None
        profile.site_id = profile.section_id = None
    session.flush()
    for model in (Section, Skill, VehiclePark, ActivityCategory):
        session.execute(delete(model))
    sections = [
        Section(code=f"AUTO-{i + 1:02}", label="Études et outillages automobiles", site_id=site.id)
        for i, site in enumerate(sites)
    ]
    skills = [Skill(code=f"AUTO-S{i + 1:02}", label=name) for i, name in enumerate(SPECIALITIES)]
    parks = [
        VehiclePark(code=f"AUTO-P{i + 1:02}", label=name, priority=list(VehicleParkPriority)[i % 3])
        for i, name in enumerate(PARKS)
    ]
    categories = [
        ActivityCategory(code=code, label=label)
        for code, label in [
            ("REUNION", "Réunions techniques"),
            ("FORMATION", "Formation et veille"),
            ("SUPPORT", "Assistance atelier"),
        ]
    ]
    session.add_all(
        [
            *sections,
            *skills,
            *parks,
            *categories,
            DocumentType(code="GAMME", label="Gamme opératoire"),
            DocumentType(code="EXPERTISE", label="Rapport d’expertise"),
        ]
    )
    session.flush()
    rng = random.Random(20260906)
    total_entries = 0
    site_counts = dict.fromkeys([s.code for s in sites], 0)
    for person_index, name in enumerate(NAMES):
        site_index = person_index % len(sites)
        site, section = sites[site_index], sections[site_index]
        pair_index = (person_index // len(sites) + site_index) % len(PAIRS)
        first, second = PAIRS[pair_index]
        person = User(
            issuer="https://synthetic.invalid/automotive",
            subject=f"auto-person-{person_index + 1:02}",
            display_name=name,
            email=f"auto-person-{person_index + 1:02}@example.test",
        )
        session.add(person)
        session.flush()
        session.add(
            UserProfile(
                user_id=person.id,
                role_code="CHEF_SECTION" if person_index < len(sites) else "RESPONSABLE_PROJET",
                site_id=site.id,
                section_id=section.id,
                daily_hours=Decimal("7.6"),
            )
        )
        primary_share = Decimal([60, 70, 80][person_index % 3])
        session.add_all(
            [
                UserSkill(user_id=person.id, skill_id=skills[first].id, percentage=primary_share),
                UserSkill(
                    user_id=person.id, skill_id=skills[second].id, percentage=100 - primary_share
                ),
            ]
        )
        session.add_all(
            [
                MonthlyCapacity(user_id=person.id, month=month_offset(today, m), percentage=100)
                for m in range(-5, 14)
            ]
        )
        assigned = []
        for index in range(12):
            number = person_index * 12 + index + 1
            park = parks[(person_index + index) % len(parks)]
            estimate = Decimal(50 + index * 15 if index < 2 else rng.randrange(100, 401, 10))
            # Completed, overdue, current and future work, with contrasting site horizons.
            if index < 2:
                start, due = today - timedelta(days=125), today - timedelta(days=65)
            elif index < 4:
                start, due = today - timedelta(days=80), today - timedelta(days=10 + index)
            elif index < 10:
                start = today - timedelta(days=45)
                due = today + timedelta(days=15 + (site_index % 3) * 90 + (index - 4) * 15)
            else:
                start = today + timedelta(days=30 + (index - 10) * 60)
                due = start + timedelta(days=60 + site_index * 20)
            subject = SUBJECTS[pair_index][(index + person_index) % 6]
            title = (
                f"{park.label} — {subject}"
                if index % 2 == 0
                else f"{park.label} — {TOOLS[(index + person_index) % 6]} pour {subject}"
            )
            nature = list(StudyNature)[number % len(StudyNature)]
            study = Study(
                reference=f"AUTO-{number:04}",
                title=title,
                description=(
                    f"Étude entièrement fictive de recette. {title}. Analyse du défaut, "
                    "définition de la réparation ou conception de l’outillage, prototype "
                    f"et essais sur composant témoin. Variante technique {number:04}."
                ),
                vehicle_park_id=park.id,
                client="Atelier automobile fictif",
                beneficiary=f"Atelier de réparation fictif {site.code}",
                technical_contact=name,
                prescriber="Bureau méthodes automobile fictif",
                nature=nature,
                is_rac=nature == StudyNature.RAC,
                is_innovation=nature in (StudyNature.INNOVATION_MCO, StudyNature.INNOVATION_OTHER),
                budget_code=f"TEST-AUTO-{today.year}-{site_index + 1:02}",
                priority_id=priorities[number % len(priorities)].id,
                planned_hours=estimate,
                consumed_hours=Decimal(0),
                start_date=start,
                requested_end_date=due - timedelta(days=7) if index % 4 == 0 else due,
                planned_end_date=due,
                status_id=statuses["OUVERTE" if start > today else "EN_COURS"],
                site_id=site.id,
                section_id=section.id,
                created_by_id=admins[0].id,
            )
            session.add(study)
            session.flush()
            share = Decimal([60, 70, 80][index % 3])
            session.add_all(
                [
                    StudyAssignment(
                        study_id=study.id, responsible_id=person.id, assigned_by_id=admins[0].id
                    ),
                    StudyRequiredSkill(
                        study_id=study.id, skill_id=skills[first].id, percentage=share
                    ),
                    StudyRequiredSkill(
                        study_id=study.id, skill_id=skills[second].id, percentage=100 - share
                    ),
                ]
            )
            assigned.append(study)
            site_counts[site.code] += 1
        for offset in range(-125, 1):
            day = today + timedelta(days=offset)
            if day.weekday() >= 5:
                continue
            available = Decimal("7.6")
            work = Decimal(["5.2", "6", "6.8"][(offset + person_index) % 3])
            for index, study in enumerate(assigned):
                if study.start_date > day or (index < 2 and day > study.requested_end_date):
                    continue
                remaining = (study.planned_hours or Decimal(0)) - study.consumed_hours
                # Keep genuine work in progress and overdue backlog for planning diagnostics.
                if index >= 2:
                    remaining = min(
                        remaining,
                        (study.planned_hours or Decimal(0)) * Decimal("0.55")
                        - study.consumed_hours,
                    )
                hours = min(work, max(Decimal(0), remaining))
                if hours <= 0:
                    continue
                session.add(
                    TimeEntry(user_id=person.id, entry_date=day, hours=hours, study_id=study.id)
                )
                study.consumed_hours += hours
                work -= hours
                available -= hours
                total_entries += 1
                if work == 0:
                    break
            if available > 0:
                session.add(
                    TimeEntry(
                        user_id=person.id,
                        entry_date=day,
                        hours=available,
                        category_id=categories[(offset + person_index) % 3].id,
                    )
                )
                total_entries += 1
        for index, study in enumerate(assigned):
            if index < 2:
                if study.consumed_hours != study.planned_hours:
                    raise ValueError("Une étude historique n’a pas pu être entièrement pointée")
                study.status_id = statuses["TERMINEE"]
            elif index == 3 and person_index % 3 == 0:
                study.status_id = statuses["BLOQUEE"]
        session.flush()
    session.execute(text("SET CONSTRAINTS ALL IMMEDIATE"))
    result: dict[str, object] = {
        "studies": 360,
        "people": 30,
        "sites": site_counts,
        "parks": PARKS,
        "specialities": SPECIALITIES,
        "time_entries": total_entries,
        "as_of": str(today),
        "availability": "100 %",
        "daily_limit": "7.6 h",
        "preserved_admins": len(admins),
    }
    AuditRepository(session).add(
        admins[0].id,
        "synthetic_reset",
        "working-dataset",
        admins[0].id,
        {"counts": inventory},
        result,
    )
    session.commit()
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--replace-business-data",
        action="store_true",
        help="Supprime les données métier ; sauvegarder la base auparavant",
    )
    args = parser.parse_args()
    settings = Settings()
    engine = build_engine(settings)
    try:
        with Session(engine) as session:
            print(
                json.dumps(
                    provision(session, settings, date.today(), args.replace_business_data),
                    ensure_ascii=False,
                    indent=2,
                )
            )
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
