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
from app.modules.planning.reporting import (
    ReportingService,
    ReportStudy,
    StudyFilters,
    next_workday,
    workdays,
)
from app.modules.planning.repository import PlanningRepository
from app.modules.planning.simulation_allocation import Displacement, SimulationMonth, allocate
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


class SkillBudget(BaseModel):
    speciality: str
    required: Decimal
    available: Decimal
    deficit: Decimal


class SiteCandidate(BaseModel):
    site_id: UUID
    site: str
    added_hours: Decimal
    additional_excess: Decimal
    missing_capacity: list[str]
    uncertain_studies: int
    before: list[CapacityMonth]
    after: list[SimulationMonth]
    displacements: list[Displacement] = Field(default_factory=list)
    existing_excess: Decimal = Decimal(0)
    deadline_deficit: Decimal = Decimal(0)
    feasibility: str = "Données insuffisantes"
    studies: list[ReportStudy] = Field(default_factory=list)
    budgets: list[SkillBudget] = Field(default_factory=list)


class SiteComparison(BaseModel):
    start_date: date
    end_date: date
    park: str
    park_priority: str
    study_priority: str
    client_deadline_exceeded: bool
    candidates: list[SiteCandidate]
    target_date: date | None = None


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
        plan_start = max(date.today(), start.replace(day=1))
        plan_end = end.replace(day=monthrange(end.year, end.month)[1])
        report = ReportingService(self.session, self.actor).report(StudyFilters())
        # One extra year exposes displaced work; residual hours remain explicit.
        horizon = max(plan_end, report.end_date)
        plan_end = date(
            horizon.year + 1, horizon.month, monthrange(horizon.year + 1, horizon.month)[1]
        )
        days = workdays(plan_start, plan_end)
        people = WorkforceService(self.session, self.actor).page()
        labels = PlanningRepository(self.session).labels()
        cells = capacity_cells(report, people, plan_start, plan_end)
        window = capacity_cells(report, people, start, end)
        ranks = {p.id: -(p.rank or 0) for p in options.priorities}

        def park_rank(value: str | None) -> int:
            return {"P0": 0, "P1": 1, "P2": 2}.get(str(value), 99)

        demand_rank = (park_rank(park.priority), ranks[demand.priority_id])
        eligible_cells = {}
        priorities = {}
        for study in report.studies:
            if study.priority_id is None:
                continue
            rank = (park_rank(study.park_priority), ranks.get(study.priority_id, -999999))
            if rank <= demand_rank or study.remaining_hours is None or not study.planned_end_date:
                continue
            priorities[study.reference] = rank
            partial = report.model_copy(update={"studies": [study]})
            eligible_cells[study.reference] = monthly_diagnostics(
                capacity_cells(partial, [], start, end), labels
            )
        candidates: list[SiteCandidate] = []
        for site in options.sites:
            before: dict[tuple[UUID, UUID | None, date], CapacityCell] = {}
            projected: list[SimulationMonth] = []
            moves: list[Displacement] = []
            missing: list[str] = []
            uncertain: set[UUID] = set()
            deficit = Decimal(0)
            budgets: list[SkillBudget] = []
            for day in days:
                # Unclassified demand cannot be assigned to a precise specialty budget.
                uncertain.update(cells.get((site.id, None, day), CapacityCell()).uncertain)
            for share in demand.shares:
                if not share.percentage:
                    continue
                total = demand.hours * share.percentage / 100
                capacity = Decimal(0)
                available = Decimal(0)
                for day in days:
                    key = (site.id, share.skill_id, day)
                    cell = cells.get(key, CapacityCell())
                    before[key] = cell
                    uncertain.update(cell.uncertain)
                monthly = monthly_diagnostics(
                    {k: v for k, v in before.items() if k[1] == share.skill_id}, labels
                )
                requested = monthly_diagnostics(
                    {k: v for k, v in window.items() if k[0] == site.id and k[1] == share.skill_id},
                    labels,
                )
                room = {r.month: max(Decimal(0), r.capacity - r.load) for r in requested}
                capacity = sum((r.capacity for r in requested), Decimal(0))
                available = sum(room.values(), Decimal(0))
                eligible = {
                    (r.month, ref): r.load
                    for ref, rows in eligible_cells.items()
                    for r in rows
                    if r.site_id == site.id
                    and r.skill_id == share.skill_id
                    and not r.uncertain_studies
                }
                allocated, displaced, remaining = allocate(
                    monthly, eligible, room, total, end, priorities
                )
                projected.extend(allocated)
                moves.extend(displaced)
                if total and not capacity:
                    missing.append(labels.get(share.skill_id, str(share.skill_id)))
                deficit += remaining
                budgets.append(
                    SkillBudget(
                        speciality=labels.get(share.skill_id, str(share.skill_id)),
                        required=total,
                        available=available,
                        deficit=remaining,
                    )
                )
            initial = monthly_diagnostics(before, labels)
            references = {reference for row in projected for reference in row.study_references}
            uncertain.update(
                s.id
                for s in report.studies
                if s.site_id == site.id and s.reference in references and s.planned_end_date is None
            )
            candidates.append(
                SiteCandidate(
                    site_id=site.id,
                    site=site.label,
                    added_hours=demand.hours - deficit,
                    displacements=moves,
                    additional_excess=sum((r.excess_hours for r in projected), Decimal(0))
                    - sum((r.excess_hours for r in initial), Decimal(0)),
                    missing_capacity=missing,
                    uncertain_studies=len(uncertain),
                    before=initial,
                    after=projected,
                    existing_excess=sum((r.excess_hours for r in initial), Decimal(0)),
                    deadline_deficit=deficit,
                    feasibility="Données insuffisantes"
                    if uncertain
                    else "Déficit identifié"
                    if deficit
                    else "Capacité suffisante",
                    studies=[s for s in report.studies if s.site_id == site.id],
                    budgets=budgets,
                )
            )
        candidates.sort(
            key=lambda c: (
                bool(c.missing_capacity),
                c.deadline_deficit,
                sum((m.hours for m in c.displacements), Decimal(0)),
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
            target_date=end,
        )
