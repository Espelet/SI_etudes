"""Coordinate validation, permissions and domain operations for permission-scoped data exports."""

import io
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any
from uuid import uuid4
from zipfile import ZIP_DEFLATED, ZipFile

from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.db.base import Base
from app.modules.administration.repository import AuditRepository
from app.modules.exports.formatting import csv_bytes, json_text
from app.modules.exports.repository import Bundle, ExportRepository, Row
from app.modules.planning.reporting import ReportingService, ReportStudy, StudyFilters
from app.modules.planning.service import PlanningService
from app.modules.studies.lifecycle import LABELS, lifecycle_status, revision_label
from app.modules.users.repository import UserRepository


class ExportService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.repo = ExportRepository(session)

    @staticmethod
    def index(rows: list[Row], key: str = "id") -> dict[Any, Row]:
        return {row[key]: row for row in rows}

    @staticmethod
    def related(rows: list[Row], key: str, value: object) -> list[Row]:
        return [r for r in rows if r[key] == value]

    def filter_bundle(
        self,
        data: Bundle,
        filters: StudyFilters,
        start: date | None = None,
        end: date | None = None,
    ) -> Bundle:
        sites, sections = self.index(data["sites"]), self.index(data["sections"])
        users, assignments = (
            self.index(data["users"]),
            self.index(data["study_assignments"], "study_id"),
        )
        parks, priorities, statuses = (
            self.index(data[n]) for n in ("vehicle_parks", "study_priorities", "study_statuses")
        )
        skills = self.index(data["skills"])
        for value, allowed in (
            (filters.site, sites),
            (filters.section, sections),
            (filters.responsible, users),
        ):
            if value is not None and value not in allowed:
                raise DomainError(403, "Filtre hors du périmètre exportable")
        matcher = ReportingService(self.session, self.actor)
        selected = []
        if (start is None) != (end is None) or (start and end and end < start):
            raise DomainError(422, "Période d’export invalide")
        for study in data["studies"]:
            code = lifecycle_status(
                statuses[study["status_id"]]["code"],
                study.get("validated_at") is not None,
                study["planned_hours"],
                study["consumed_hours"],
                study["planned_end_date"],
                date.today(),
            )
            effective_id = next(
                (key for key, value in statuses.items() if value["code"] == code),
                study["status_id"],
            )
            if start and end:
                due = study["planned_end_date"] or study["requested_end_date"]
                activity = any(
                    start <= p["entry_date"] <= end
                    for p in data["time_entries"]
                    if p["study_id"] == study["id"]
                )
                if not activity and (study["start_date"] > end or due < start):
                    continue
            assignment = assignments.get(study["id"], {})
            responsible = assignment.get("responsible_id")
            links = self.related(data["study_required_skills"], "study_id", study["id"])
            finished = statuses[study["status_id"]]["code"] == "TERMINEE"
            due = study["planned_end_date"] or study["requested_end_date"]
            remaining = (
                study["planned_hours"] - study["consumed_hours"]
                if study["planned_hours"] is not None
                else None
            )
            row = ReportStudy.model_validate(
                {
                    **study,
                    "planning_index": revision_label(study.get("planning_index", 0)),
                    "responsible_id": responsible,
                    "required_skill_ids": [r["skill_id"] for r in links],
                    "skill_distribution": [
                        {"skill_id": r["skill_id"], "percentage": r["percentage"]}
                        for r in links
                        if r.get("percentage") is not None
                    ],
                    "remaining_hours": remaining,
                    "responsible": users.get(responsible, {}).get("display_name", str(responsible)),
                    "section": sections.get(study["section_id"], {}).get("label", ""),
                    "site": sites.get(study["site_id"], {}).get("label", ""),
                    "speciality": ", ".join(skills[r["skill_id"]]["label"] for r in links),
                    "park": parks[study["vehicle_park_id"]]["label"],
                    "park_priority": parks[study["vehicle_park_id"]]["priority"],
                    "priority": priorities.get(study["priority_id"], {}).get(
                        "label", "À qualifier"
                    ),
                    "status_id": effective_id,
                    "status": LABELS[code],
                    "status_code": code,
                    "finished": finished,
                    "late": not finished and due < date.today(),
                    "replanning": code == "A_REPLANIFIER",
                    "progress": study["consumed_hours"] / study["planned_hours"] * 100
                    if study["planned_hours"]
                    else None,
                    "consumed_in_period": 0,
                },
                extra="ignore",
            )
            if matcher.matches(row, filters):
                selected.append(study)
        ids = {r["id"] for r in selected}
        data["studies"] = selected
        data["client_communications"] = [
            r for r in data.get("client_communications", []) if r["study_id"] in ids
        ]
        # Study filters select related users; scope-only filters preserve people with no study.
        study_filters = filters.model_dump(
            exclude_defaults=True, exclude={"site", "section", "responsible", "sort", "descending"}
        )
        user_ids = {
            r["user_id"]
            for r in data["user_profiles"]
            if (not filters.site or r["site_id"] == filters.site)
            and (not filters.section or r["section_id"] == filters.section)
            and (not filters.responsible or r["user_id"] == filters.responsible)
        }
        if start or end:
            study_filters["consultation"] = True
        if not (filters.site or filters.section or filters.responsible):
            user_ids = {r["id"] for r in data["users"]}
        if study_filters:
            related_users = {
                r["responsible_id"] for r in data["study_assignments"] if r["study_id"] in ids
            }
            related_users.update(r["user_id"] for r in data["time_entries"] if r["study_id"] in ids)
            user_ids &= related_users
        for name in (
            "users",
            "user_profiles",
            "user_skills",
            "monthly_capacities",
            "capacities",
            "weekly_time_reviews",
        ):
            key = "id" if name == "users" else "user_id"
            data[name] = [r for r in data[name] if r[key] in user_ids]
        data["time_entries"] = [
            r
            for r in data["time_entries"]
            if r["study_id"] in ids
            or not study_filters
            and r["study_id"] is None
            and r["user_id"] in user_ids
        ]
        for name in ("study_assignments", "study_required_skills", "study_documents"):
            if name in data:
                data[name] = [r for r in data[name] if r["study_id"] in ids]
        if "study_documents" in data:
            docs = {r["id"] for r in data["study_documents"]}
            numbers = {r["number_id"] for r in data["study_documents"]}
            data["document_numbers"] = [r for r in data["document_numbers"] if r["id"] in numbers]
            data["document_versions"] = [
                r for r in data["document_versions"] if r["document_id"] in docs
            ]
            versions = {r["id"] for r in data["document_versions"]}
            data["document_decisions"] = [
                r for r in data["document_decisions"] if r["version_id"] in versions
            ]
        return data

    def consolidated(self, data: Bundle) -> dict[str, tuple[list[str], list[Row]]]:
        users, profiles = self.index(data["users"]), self.index(data["user_profiles"], "user_id")
        sites, sections = self.index(data["sites"]), self.index(data["sections"])
        skills = self.index(data["skills"])
        assignments = self.index(data["study_assignments"], "study_id")
        studies = self.index(data["studies"])
        parks, priorities, statuses = (
            self.index(data[n]) for n in ("vehicle_parks", "study_priorities", "study_statuses")
        )
        user_rows = []
        for user in data["users"]:
            profile = profiles.get(user["id"], {})
            user_rows.append(
                {
                    "utilisateur_id": user["id"],
                    "nom": user["display_name"],
                    "courriel": user["email"],
                    "identite_oidc_issuer": user["issuer"],
                    "identite_oidc_subject": user["subject"],
                    "actif": user["is_active"],
                    "cree_le": user["created_at"],
                    "profil": profile.get("role_code"),
                    "site_id": profile.get("site_id"),
                    "site": sites.get(profile.get("site_id"), {}).get("label"),
                    "section_id": profile.get("section_id"),
                    "section": sections.get(profile.get("section_id"), {}).get("label"),
                    "plafond_heures_journalieres": profile.get("daily_hours"),
                    "specialites_json": [
                        {**r, "libelle": skills[r["skill_id"]]["label"]}
                        for r in self.related(data["user_skills"], "user_id", user["id"])
                    ],
                    "capacites_mensuelles_json": self.related(
                        data["monthly_capacities"], "user_id", user["id"]
                    ),
                    "capacites_historiques_json": self.related(
                        data["capacities"], "user_id", user["id"]
                    ),
                    "controles_hebdomadaires_json": self.related(
                        data["weekly_time_reviews"], "user_id", user["id"]
                    ),
                }
            )
        entries = []
        categories = self.index(data["activity_categories"])
        for entry in data["time_entries"]:
            entries.append(
                {
                    **entry,
                    "numero_etude": studies.get(entry["study_id"], {}).get("reference"),
                    "utilisateur": users.get(entry["user_id"], {}).get("display_name"),
                    "categorie": categories.get(entry["category_id"], {}).get("label"),
                }
            )
        study_rows = []
        for study in data["studies"]:
            assignment = assignments.get(study["id"], {})
            points = self.related(entries, "study_id", study["id"])
            links = self.related(data["study_required_skills"], "study_id", study["id"])
            responsible = assignment.get("responsible_id")
            docs = []
            for doc in self.related(data.get("study_documents", []), "study_id", study["id"]):
                versions = [
                    {
                        **v,
                        "decisions": self.related(
                            data["document_decisions"], "version_id", v["id"]
                        ),
                    }
                    for v in self.related(data["document_versions"], "document_id", doc["id"])
                ]
                docs.append(
                    {
                        **doc,
                        "reservation": self.index(data["document_numbers"]).get(doc["number_id"]),
                        "versions": versions,
                    }
                )
            study_rows.append(
                {
                    "numero_etude": study["reference"],
                    **{k: v for k, v in study.items() if k != "reference"},
                    "responsable_id": responsible,
                    "responsable": users.get(responsible, {}).get("display_name"),
                    "responsable_profil_json": profiles.get(responsible),
                    "site": sites.get(study["site_id"], {}).get("label"),
                    "section": sections.get(study["section_id"], {}).get("label"),
                    "parc_json": parks[study["vehicle_park_id"]],
                    "priorite_json": priorities.get(study["priority_id"]),
                    "statut_json": statuses[study["status_id"]],
                    "statut_effectif": LABELS[
                        lifecycle_status(
                            statuses[study["status_id"]]["code"],
                            study.get("validated_at") is not None,
                            study["planned_hours"],
                            study["consumed_hours"],
                            study["planned_end_date"],
                            date.today(),
                        )
                    ],
                    "affectation_json": assignment,
                    "specialites_json": [
                        {**r, "libelle": skills[r["skill_id"]]["label"]} for r in links
                    ],
                    "reste_a_charge_heures": study["planned_hours"] - study["consumed_hours"]
                    if study["planned_hours"] is not None
                    else None,
                    "heures_pointees_calculees": sum((r["hours"] for r in points), Decimal(0)),
                    "pointages_json": points,
                    **({"documents_json": docs} if "study_documents" in data else {}),
                }
            )
        return {
            "etudes": (
                ["numero_etude"]
                + [c for c in self.repo.columns("studies") if c != "reference"]
                + [
                    "responsable_id",
                    "responsable",
                    "responsable_profil_json",
                    "site",
                    "section",
                    "parc_json",
                    "priorite_json",
                    "statut_json",
                    "statut_effectif",
                    "affectation_json",
                    "specialites_json",
                    "reste_a_charge_heures",
                    "heures_pointees_calculees",
                    "pointages_json",
                ]
                + (["documents_json"] if "study_documents" in data else []),
                study_rows,
            ),
            "utilisateurs": (
                [
                    "utilisateur_id",
                    "nom",
                    "courriel",
                    "identite_oidc_issuer",
                    "identite_oidc_subject",
                    "actif",
                    "cree_le",
                    "profil",
                    "site_id",
                    "site",
                    "section_id",
                    "section",
                    "plafond_heures_journalieres",
                    "specialites_json",
                    "capacites_mensuelles_json",
                    "capacites_historiques_json",
                    "controles_hebdomadaires_json",
                ],
                user_rows,
            ),
            "pointage": (
                self.repo.columns("time_entries") + ["numero_etude", "utilisateur", "categorie"],
                entries,
            ),
        }

    def export(
        self, kind: str, filters: StudyFilters, start: date | None = None, end: date | None = None
    ) -> tuple[bytes, str, str]:
        self.actor.require("exports.read")
        if kind not in ("etudes", "utilisateurs", "pointage", "archive"):
            raise DomainError(404, "Export inconnu")
        lock_and_authorize(UserRepository(self.session), self.actor, "exports.read")
        site, section = PlanningService(self.session, self.actor).scope()
        include_documents = "documents.read" in self.actor.permissions
        data = self.filter_bundle(
            self.repo.scope(site, section, include_documents), filters, start, end
        )
        files = self.consolidated(data)
        if kind != "archive":
            columns, rows = files[kind]
            content, filename, media_type = (
                csv_bytes(columns, rows),
                f"{kind}.csv",
                "text/csv; charset=utf-8",
            )
        else:
            stream = io.BytesIO()
            with ZipFile(stream, "w", ZIP_DEFLATED) as archive:
                for name, (columns, rows) in files.items():
                    archive.writestr(f"{name}.csv", csv_bytes(columns, rows))
                for name, rows in data.items():
                    archive.writestr(
                        f"sources/{name}.csv", csv_bytes(self.repo.columns(name), rows, source=True)
                    )
                archive.writestr(
                    "manifest.json",
                    json_text(
                        {
                            "format_version": 1,
                            "created_at": datetime.now(UTC),
                            "site_id": site,
                            "section_id": section,
                            "filters": filters.model_dump(mode="json"),
                            "documents_inclus": include_documents,
                            "counts": {name: len(rows) for name, rows in data.items()},
                            "schema_sources": {
                                name: {
                                    "columns": {
                                        c.name: {"type": str(c.type), "nullable": c.nullable}
                                        for c in Base.metadata.tables[name].columns
                                    },
                                    "primary_key": list(
                                        Base.metadata.tables[name].primary_key.columns.keys()
                                    ),
                                    "foreign_keys": {
                                        c.name: [fk.target_fullname for fk in c.foreign_keys]
                                        for c in Base.metadata.tables[name].columns
                                        if c.foreign_keys
                                    },
                                }
                                for name in data
                            },
                            "relations_hors_perimetre": (
                                "Les UUID d’acteurs hors site sont conservés sans leur profil. "
                                "Les tables audit et documents restent soumises aux droits."
                            ),
                            "cle_etudes": "numero_etude",
                            "relations_sources": "UUID et clés composites conservés",
                            "source_null_marker": "\\N",
                            ("source_backslash"): (
                                "Un antislash initial est doublé dans les textes sources"
                            ),
                            "consultation": {"start": start, "end": end},
                            "encoding": "UTF-8 BOM",
                            "delimiter": ";",
                            "decimal": ".",
                            ("csv_escape"): (
                                "Retirer une apostrophe initiale des cellules texte préfixées : = "
                                "+ - @ ou apostrophe (après espaces)."
                            ),
                            "excluded": [
                                "fichiers DOCX/PDF",
                                "secrets et bases du fournisseur OIDC",
                                "journal technique audit_logs",
                            ]
                            + ([] if include_documents else ["données documentaires"]),
                        }
                    ),
                )
            content, filename, media_type = (
                stream.getvalue(),
                f"export_{date.today()}.zip",
                "application/zip",
            )
        AuditRepository(self.session).add(
            self.actor.id,
            "exported",
            "exports",
            uuid4(),
            None,
            {
                "format": kind,
                "site_id": str(site) if site else None,
                "section_id": str(section) if section else None,
                "counts": {name: len(rows) for name, rows in data.items()},
                "filters": filters.model_dump(mode="json"),
            },
        )
        self.session.commit()
        return content, filename, media_type
