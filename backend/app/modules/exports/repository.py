"""Database reads and persistence operations for permission-scoped data exports, using the caller-
owned session.
"""

from typing import Any
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db.base import Base

Row = dict[str, Any]
Bundle = dict[str, list[Row]]


class ExportRepository:
    def __init__(self, session: Session):
        self.session = session

    def rows(
        self, name: str, column: str | None = None, ids: set[object] | None = None
    ) -> list[Row]:
        table = Base.metadata.tables[name]
        query = select(table)
        if column is not None:
            query = query.where(table.c[column].in_(ids or set()))
        return [
            dict(row)
            for row in self.session.execute(query.order_by(*table.primary_key.columns)).mappings()
        ]

    def columns(self, name: str) -> list[str]:
        return list(Base.metadata.tables[name].columns.keys())

    def scope(self, site: UUID | None, section: UUID | None, documents: bool) -> Bundle:
        data: Bundle = {}
        studies, profiles = Base.metadata.tables["studies"], Base.metadata.tables["user_profiles"]
        for name, table in [("studies", studies), ("user_profiles", profiles)]:
            query = select(table)
            if site is not None:
                query = query.where(table.c.site_id == site)
            if section is not None:
                query = query.where(table.c.section_id == section)
            data[name] = [
                dict(row)
                for row in self.session.execute(
                    query.order_by(*table.primary_key.columns)
                ).mappings()
            ]
        study_ids = {r["id"] for r in data["studies"]}
        user_ids = {r["user_id"] for r in data["user_profiles"]}
        for name in (
            "users",
            "user_skills",
            "monthly_capacities",
            "capacities",
            "weekly_time_reviews",
        ):
            data[name] = self.rows(name, "id" if name == "users" else "user_id", user_ids)
        if site is None and section is None:
            data["users"] = self.rows("users")
            user_ids = {r["id"] for r in data["users"]}
        for name in ("study_assignments", "study_required_skills"):
            data[name] = self.rows(name, "study_id", study_ids)
        data["client_communications"] = self.rows("client_communications", "study_id", study_ids)
        organization_ids = {r["organization_id"] for r in data["studies"] if r["organization_id"]}
        organization_ids.update(
            r["organization_id"] for r in data["user_profiles"] if r["organization_id"]
        )
        data["client_organizations"] = (
            self.rows("client_organizations")
            if site is None and section is None
            else self.rows("client_organizations", "id", organization_ids)
        )
        entries = Base.metadata.tables["time_entries"]
        query = select(entries).where(
            or_(
                entries.c.study_id.in_(study_ids),
                entries.c.study_id.is_(None) & entries.c.user_id.in_(user_ids),
            )
        )
        data["time_entries"] = [
            dict(r)
            for r in self.session.execute(
                query.order_by(entries.c.entry_date, entries.c.id)
            ).mappings()
        ]
        for name in (
            "vehicle_parks",
            "skills",
            "study_priorities",
            "study_statuses",
            "activity_categories",
            "roles",
            "permissions",
            "role_permissions",
        ):
            data[name] = self.rows(name)
        data["sites"] = self.rows("sites", "id", {site}) if site else self.rows("sites")
        data["sections"] = (
            self.rows("sections", "site_id", {site}) if site else self.rows("sections")
        )
        if section:
            data["sections"] = [r for r in data["sections"] if r["id"] == section]
        data["planning_periods"] = (
            self.rows("planning_periods", "id", {r["period_id"] for r in data["capacities"]})
            if site
            else self.rows("planning_periods")
        )
        if documents:
            data["study_documents"] = self.rows("study_documents", "study_id", study_ids)
            docs = data["study_documents"]
            data["document_numbers"] = self.rows(
                "document_numbers", "id", {r["number_id"] for r in docs}
            )
            data["document_types"] = self.rows("document_types")
            data["document_versions"] = self.rows(
                "document_versions", "document_id", {r["id"] for r in docs}
            )
            data["document_decisions"] = self.rows(
                "document_decisions", "version_id", {r["id"] for r in data["document_versions"]}
            )
        return data
