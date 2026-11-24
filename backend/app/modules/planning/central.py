"""Central portfolio summaries over the shared, filtered reporting data."""

from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import Actor
from app.modules.planning.capacity_analysis import (
    CapacityMonth,
    capacity_cells,
    monthly_diagnostics,
)
from app.modules.planning.reporting import (
    ReportingService,
    ReportRead,
    StudyFilters,
    day_capacity,
    workdays,
)
from app.modules.planning.repository import PlanningRepository
from app.modules.planning.workforce import WorkforceService
from app.modules.studies.distribution import skill_fraction


class CentralGroup(BaseModel):
    id: str
    label: str
    studies: int = 0
    late: int = 0
    replanning: int = 0
    consumed: Decimal = Decimal(0)
    remaining: Decimal = Decimal(0)
    load: Decimal = Decimal(0)
    capacity: Decimal = Decimal(0)
    overload: Decimal = Decimal(0)


class SiteAnalysis(CentralGroup):
    site_id: str
    site: str
    uncertain_studies: int = 0


class CentralReport(ReportRead):
    capacity_months: list[CapacityMonth] = Field(default_factory=list)
    sites: list[CentralGroup] = Field(default_factory=list)
    specialities: list[CentralGroup] = Field(default_factory=list)
    site_specialities: list[SiteAnalysis] = Field(default_factory=list)
    site_natures: list[SiteAnalysis] = Field(default_factory=list)
    site_parks: list[SiteAnalysis] = Field(default_factory=list)
    economic_gains: Decimal | None = None
    on_time_delivery_rate: Decimal | None = None
    capacity: Decimal
    overloaded_people: int
    overloaded_months: int


class CentralService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor

    def report(
        self, filters: StudyFilters, start: date | None = None, end: date | None = None
    ) -> CentralReport:
        self.actor.require("steering.central")
        report = ReportingService(self.session, self.actor).report(filters, start, end)
        labels = PlanningRepository(self.session).labels()
        sites: dict[str, CentralGroup] = {}
        skills: dict[str, CentralGroup] = {}
        site_skills: dict[str, SiteAnalysis] = {}
        site_parks: dict[str, SiteAnalysis] = {}
        site_natures: dict[str, SiteAnalysis] = {}

        def cross(
            rows: dict[str, SiteAnalysis],
            site_id: UUID | None,
            site: str,
            identifier: UUID | str | None,
            label: str,
        ) -> SiteAnalysis:
            key = f"{site_id}:{identifier}"
            return rows.setdefault(
                key, SiteAnalysis(id=key, label=label, site_id=str(site_id), site=site)
            )

        def group(
            groups: dict[str, CentralGroup], identifier: UUID | str | None, label: str
        ) -> CentralGroup:
            key = str(identifier) if identifier else "unassigned"
            return groups.setdefault(key, CentralGroup(id=key, label=label))

        for study in report.studies:
            site = group(sites, study.site_id, study.site)
            rows: list[tuple[CentralGroup, Decimal]] = [
                (site, skill_fraction(study.skill_distribution, filters.selected_skills)),
                (
                    cross(
                        site_natures,
                        study.site_id,
                        study.site,
                        study.nature,
                        study.nature or "À qualifier",
                    ),
                    skill_fraction(study.skill_distribution, filters.selected_skills),
                ),
                (
                    cross(site_parks, study.site_id, study.site, study.vehicle_park_id, study.park),
                    skill_fraction(study.skill_distribution, filters.selected_skills),
                ),
            ]
            skill_ids: list[UUID | None] = list(study.required_skill_ids) or [None]
            for skill_id in skill_ids:
                if filters.selected_skills and skill_id not in (
                    filters.selected_skills
                    if isinstance(filters.selected_skills, tuple)
                    else (filters.selected_skills,)
                ):
                    continue
                label = (
                    labels.get(skill_id, str(skill_id)) if skill_id else "Sans spécialité requise"
                )
                fraction = skill_fraction(study.skill_distribution, skill_id)
                skill_group = group(skills, skill_id, label)
                local_skill = cross(site_skills, study.site_id, study.site, skill_id, label)
                local_skill.uncertain_studies += int(
                    (not study.skill_distribution and len(study.required_skill_ids) != 1)
                    or study.remaining_hours is None
                )
                rows.extend([(skill_group, fraction), (local_skill, fraction)])
            for row, fraction in rows:
                row.studies += 1
                row.late += int(study.late)
                row.replanning += int(study.replanning)
                # Actual time entries are not classified by skill; do not reinterpret them.
                row.consumed += study.consumed_hours
                row.remaining += (
                    max(Decimal(0), study.remaining_hours or Decimal(0)) * fraction
                    if not study.finished
                    else 0
                )
                # A skill-filtered report already contains the weighted projected demand.
                selected_fraction = skill_fraction(
                    study.skill_distribution, filters.selected_skills
                )
                row.load += study.projected_hours * (
                    fraction / selected_fraction if selected_fraction else Decimal(0)
                )
        included = {person.user_id for person in report.people}
        days = workdays(report.start_date, report.end_date)
        people = WorkforceService(self.session, self.actor).page()
        for person in people:
            if person.id not in included:
                continue
            site = group(
                sites,
                person.site_id,
                labels.get(person.site_id, "Sans site") if person.site_id else "Sans site",
            )
            site.capacity += sum(
                (day_capacity(person, day, filters.selected_skills) for day in days), Decimal(0)
            )
            for allocation in person.specialities:
                if filters.selected_skills and allocation.skill_id not in (
                    filters.selected_skills
                    if isinstance(filters.selected_skills, tuple)
                    else (filters.selected_skills,)
                ):
                    continue
                skill = group(
                    skills,
                    allocation.skill_id,
                    labels.get(allocation.skill_id, str(allocation.skill_id)),
                )
                site_skill = cross(
                    site_skills,
                    person.site_id,
                    site.label,
                    allocation.skill_id,
                    labels.get(allocation.skill_id, str(allocation.skill_id)),
                )
                site_skill.capacity += sum(
                    (day_capacity(person, day, allocation.skill_id) for day in days), Decimal(0)
                )
                skill.capacity += sum(
                    (day_capacity(person, day, allocation.skill_id) for day in days), Decimal(0)
                )
        for row in [*sites.values(), *skills.values(), *site_skills.values()]:
            row.capacity = row.capacity.quantize(Decimal(".01"))
            row.overload = max(Decimal(0), row.load - row.capacity)
        return CentralReport(
            **report.model_dump(),
            capacity_months=monthly_diagnostics(
                capacity_cells(
                    report, people, report.start_date, report.end_date, filters.selected_skills
                ),
                labels,
            )
            if start is None
            else [],
            sites=sorted(sites.values(), key=lambda g: g.label),
            specialities=sorted(skills.values(), key=lambda g: g.label),
            site_specialities=sorted(
                site_skills.values(), key=lambda g: (-g.overload, g.site, g.label)
            ),
            site_natures=sorted(site_natures.values(), key=lambda g: (g.site, g.label)),
            site_parks=sorted(site_parks.values(), key=lambda g: (g.site, g.label)),
            capacity=sum((p.capacity for p in report.people), Decimal(0)),
            overloaded_people=sum(p.load > p.capacity for p in report.people),
            overloaded_months=sum(d.load > d.capacity for d in report.timeline),
        )
