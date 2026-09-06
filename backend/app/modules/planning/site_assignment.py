"""Read-only comparison of sites for a new study's specialty demand."""

from calendar import monthrange
from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.planning.capacity_analysis import (
    CapacityCell,
    CapacityMonth,
    capacity_cells,
    monthly_diagnostics,
)
from app.modules.planning.reporting import ReportingService, StudyFilters, next_workday, workdays
from app.modules.planning.repository import PlanningRepository
from app.modules.planning.workforce import WorkforceService
from app.modules.studies.distribution import StudyDistributionWrite
from app.modules.studies.nature import StudyNature
from app.modules.studies.options import creation_options


class SiteDemand(StudyDistributionWrite):
    park_id: UUID
    priority_id: UUID
    nature: StudyNature | None = None
    hours: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    start_date: date
    requested_end_date: date
    planned_end_date: date | None = None

    @model_validator(mode="after")
    def dates_consistent(self) -> "SiteDemand":
        if self.requested_end_date < self.start_date or (
            self.planned_end_date and self.planned_end_date < self.start_date
        ):
            raise ValueError("Les échéances doivent suivre le début")
        return self


class SiteCandidate(BaseModel):
    site_id: UUID
    site: str
    added_hours: Decimal
    additional_excess: Decimal
    missing_capacity: list[str]
    uncertain_studies: int
    before: list[CapacityMonth]
    after: list[CapacityMonth]


class SiteComparison(BaseModel):
    start_date: date
    end_date: date
    park: str
    park_priority: str
    study_priority: str
    client_deadline_exceeded: bool
    candidates: list[SiteCandidate]


class SiteAssignmentService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor

    def preview(self, demand: SiteDemand) -> SiteComparison:
        self.actor.require("steering.central")
        options = creation_options(self.session, self.actor)
        park = next((p for p in options.parks if p.id == demand.park_id), None)
        priority = next((p for p in options.priorities if p.id == demand.priority_id), None)
        skill_ids = {s.id for s in options.skills}
        if (
            park is None
            or priority is None
            or any(s.skill_id not in skill_ids for s in demand.shares)
        ):
            raise DomainError(422, "Parc, priorité ou spécialité absent ou désactivé")
        start = next_workday(max(date.today(), demand.start_date))
        end = demand.planned_end_date or demand.requested_end_date
        if end < start or (end - start).days > 5 * 366:
            raise DomainError(
                422, "La fenêtre doit inclure un jour ouvré futur et ne pas dépasser cinq ans"
            )
        demand_days = workdays(start, end)
        plan_start = max(date.today(), start.replace(day=1))
        plan_end = end.replace(day=monthrange(end.year, end.month)[1])
        days = workdays(plan_start, plan_end)
        report = ReportingService(self.session, self.actor).report(StudyFilters())
        people = WorkforceService(self.session, self.actor).page()
        labels = PlanningRepository(self.session).labels()
        cells = capacity_cells(report, people, plan_start, plan_end)
        candidates: list[SiteCandidate] = []
        for site in options.sites:
            before: dict[tuple[UUID, UUID | None, date], CapacityCell] = {}
            after: dict[tuple[UUID, UUID | None, date], CapacityCell] = {}
            missing: list[str] = []
            uncertain: set[UUID] = set()
            for day in days:
                # Unclassified demand cannot be assigned to a precise specialty budget.
                uncertain.update(cells.get((site.id, None, day), CapacityCell()).uncertain)
            for share in demand.shares:
                if not share.percentage:
                    continue
                total = demand.hours * share.percentage / 100
                capacity = Decimal(0)
                additions = {
                    day: (total * (index + 1) / len(demand_days)).quantize(Decimal(".0001"))
                    - (total * index / len(demand_days)).quantize(Decimal(".0001"))
                    for index, day in enumerate(demand_days)
                }
                for day in days:
                    key = (site.id, share.skill_id, day)
                    cell = cells.get(key, CapacityCell())
                    before[key] = cell
                    capacity += cell.capacity
                    uncertain.update(cell.uncertain)
                    added = additions.get(day, Decimal(0))
                    after[key] = CapacityCell(
                        load=cell.load + added,
                        capacity=cell.capacity,
                        uncertain=cell.uncertain.copy(),
                        references=cell.references.copy(),
                    )
                if total and not capacity:
                    missing.append(labels.get(share.skill_id, str(share.skill_id)))
            initial = monthly_diagnostics(before, labels)
            projected = monthly_diagnostics(after, labels)
            candidates.append(
                SiteCandidate(
                    site_id=site.id,
                    site=site.label,
                    added_hours=demand.hours,
                    additional_excess=sum((r.excess_hours for r in projected), Decimal(0))
                    - sum((r.excess_hours for r in initial), Decimal(0)),
                    missing_capacity=missing,
                    uncertain_studies=len(uncertain),
                    before=initial,
                    after=projected,
                )
            )
        candidates.sort(
            key=lambda c: (
                bool(c.missing_capacity),
                c.additional_excess,
                c.uncertain_studies,
                c.site,
            )
        )
        return SiteComparison(
            start_date=plan_start,
            end_date=plan_end,
            park=park.label,
            park_priority=str(park.priority),
            study_priority=priority.label,
            client_deadline_exceeded=end > demand.requested_end_date,
            candidates=candidates,
        )
