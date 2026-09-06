"""Explainable recommendations; a separate, optimistic-locked human decision."""

import hashlib
from datetime import UTC, date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository, ReferenceRepository
from app.modules.planning.reporting import day_capacity, next_workday, workdays
from app.modules.planning.repository import PlanningRepository
from app.modules.planning.workforce import WorkforceService
from app.modules.sites.models import Section
from app.modules.studies.repository import StudyRepository
from app.modules.studies.schemas import StudyRead
from app.modules.studies.service import StudyService, study_read
from app.modules.users.repository import UserRepository


class Candidate(BaseModel):
    user_id: UUID
    name: str
    section_id: UUID | None
    section: str
    eligible: bool
    score: Decimal
    skill_score: Decimal
    capacity_score: Decimal
    park_score: Decimal
    matched_skills: list[str]
    missing_skills: list[str]
    capacity: Decimal
    existing_load: Decimal
    available: Decimal
    available_after: Decimal | None
    unknown_estimates: int
    park_studies: int
    park_hours: Decimal
    first_available: date | None
    projected_finish: date | None
    reasons: list[str]


class Recommendations(BaseModel):
    study_id: UUID
    reference: str
    title: str
    updated_at: datetime
    current_responsible_id: UUID
    section_id: UUID
    start_date: date
    end_date: date
    requested_end_date: date
    remaining: Decimal | None
    park: str
    park_priority: str
    study_priority: str
    capacity_weight: Decimal
    park_weight: Decimal
    warnings: list[str]
    candidates: list[Candidate]
    revision: str = ""


class AssignmentDecision(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    user_id: UUID
    revision: str = Field(min_length=64, max_length=64)
    reason: str = Field(min_length=1, max_length=1000)


class AssignmentService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.studies = StudyRepository(session)
        self.planning = PlanningRepository(session)

    def studies_list(self) -> list[StudyRead]:
        self.actor.require("studies.manage")
        site = StudyService(self.session, self.actor).management_site()
        return [
            study_read(self.studies, s)
            for s, _, _, _, status in self.planning.studies(site, None)
            if status.code != "TERMINEE"
        ]

    def recommend(self, study_id: UUID) -> Recommendations:
        self.actor.require("studies.manage")
        target = StudyService(self.session, self.actor).get(study_id)
        raw = self.planning.studies(target.site_id, None)
        _, _, park, priority, status = next(row for row in raw if row[0].id == study_id)
        if status.code == "TERMINEE":
            raise DomainError(422, "Une étude terminée ne peut pas être réaffectée")
        first = next_workday(max(date.today(), target.start_date))
        last = max(first, target.planned_end_date or target.requested_end_date)
        if (last - first).days > 3660:
            raise DomainError(422, "L’aide à l’affectation est limitée à un horizon de dix ans")
        days = workdays(first, last)
        labels = self.planning.labels()
        required = set(target.required_skill_ids)
        remaining = (
            max(Decimal(0), target.remaining_hours) if target.remaining_hours is not None else None
        )
        # High priorities favor immediate available capacity; normal priorities give
        # relatively more weight to existing experience on the same park.
        park_urgency = Decimal(6 - int(park.priority.value[1:])) / 6
        ranks = [p.rank for p in self.studies.priorities()]
        low, high = min(ranks), max(ranks)
        study_urgency = Decimal(priority.rank - low) / (high - low) if high > low else Decimal(1)
        capacity_weight = (Decimal(25) + Decimal(15) * (park_urgency + study_urgency) / 2).quantize(
            Decimal(".01")
        )
        park_weight = Decimal(50) - capacity_weight
        candidates = []
        team = WorkforceService(self.session, self.actor).page()
        for person in team:
            if (
                not person.active
                or person.role != "RESPONSABLE_PROJET"
                or person.site_id != target.site_id
            ):
                continue
            skills = {s.skill_id for s in person.specialities}
            missing = required - skills
            matched = required & skills
            section = person.section_id
            # Capacity is bounded by the combined shares of the required skills.
            # The study has no per-speciality effort split, so this is an estimate.
            share = (
                min(
                    Decimal(1),
                    sum(
                        (s.percentage for s in person.specialities if s.skill_id in required),
                        Decimal(0),
                    )
                    / 100,
                )
                if required
                else Decimal(1)
            )
            capacity_by_day = {d: day_capacity(person, d, None) * share for d in days}
            existing_by_day = dict.fromkeys(days, Decimal(0))
            unknown = 0
            history_count = 0
            history_hours = Decimal(0)
            for s, owner, other_park, _, state in raw:
                if owner.id != person.id or s.id == study_id:
                    continue
                if other_park.id == park.id:
                    history_count += 1
                    history_hours += s.consumed_hours
                if state.code == "TERMINEE":
                    continue
                begin = next_workday(max(date.today(), s.start_date))
                finish = max(begin, s.planned_end_date or s.requested_end_date)
                if begin > last or finish < first:
                    continue
                if s.planned_hours is None:
                    unknown += 1
                    continue
                if (finish - begin).days > 36600:
                    raise DomainError(422, "Une étude du portefeuille dépasse l’horizon de calcul")
                schedule = workdays(begin, finish)
                effort = max(Decimal(0), s.planned_hours - s.consumed_hours) / len(schedule)
                for d in schedule:
                    if d in existing_by_day:
                        existing_by_day[d] += effort
            capacity = sum(capacity_by_day.values(), Decimal(0))
            existing = sum(existing_by_day.values(), Decimal(0))
            free = {d: max(Decimal(0), capacity_by_day[d] - existing_by_day[d]) for d in days}
            available = capacity - existing
            first_available = next((d for d in days if free[d] > 0), None)
            projected_finish = first if remaining == 0 else None
            accumulated = Decimal(0)
            for d in days:
                accumulated += free[d]
                if remaining is not None and accumulated >= remaining and projected_finish is None:
                    projected_finish = d
            skill_score = Decimal(50) * len(matched) / len(required) if required else Decimal(50)
            coverage = (
                min(Decimal(1), sum(free.values(), Decimal(0)) / remaining)
                if remaining
                else (Decimal(1) if remaining == 0 else Decimal(0))
            )
            capacity_score = capacity_weight * coverage
            park_score = park_weight * min(Decimal(1), Decimal(history_count) / 5)
            valid_section = section is not None and self.studies.responsible_is_valid(
                person.id, target.site_id, section
            )
            reference = (
                ReferenceRepository(self.session).get("sections", section) if section else None
            )
            valid_section = bool(
                valid_section
                and isinstance(reference, Section)
                and reference.is_active
                and reference.site_id == target.site_id
            )
            reasons = [
                f"Spécialités : {len(matched)}/{len(required)} requises détenues."
                if required
                else "Aucune spécialité requise.",
                f"Capacité utile {capacity:.2f} h ; charge existante {existing:.2f} h ; "
                f"solde {available:.2f} h.",
                f"Expérience observée sur le parc : {history_count} étude(s), "
                f"{history_hours:.2f} h consommées.",
            ]
            if required:
                reasons.append(
                    f"Part capacitaire des spécialités requises : {share * 100:.2f} % ; "
                    "toute la charge existante est déduite par prudence."
                )
            if unknown:
                reasons.append(f"{unknown} étude(s) sans estimation : disponibilité indicative.")
            if remaining is None:
                reasons.append("Charge de l’étude non estimée : faisabilité non calculable.")
            elif projected_finish is None:
                reasons.append(
                    "Capacité insuffisante avant l’échéance ; replanification nécessaire."
                )
            else:
                reasons.append(f"Fin estimée au {projected_finish}.")
                if projected_finish > target.requested_end_date:
                    reasons.append("La fin estimée dépasse la date souhaitée.")
            if not valid_section:
                reasons.append("Section de rattachement obligatoire pour affecter cette personne.")
            if missing:
                reasons.append("Affectation impossible : spécialités requises manquantes.")
            candidates.append(
                Candidate(
                    user_id=person.id,
                    name=person.name,
                    section_id=section,
                    section=labels.get(section, "Sans section") if section else "Sans section",
                    eligible=not missing and valid_section,
                    score=(skill_score + capacity_score + park_score).quantize(Decimal(".01")),
                    skill_score=skill_score.quantize(Decimal(".01")),
                    capacity_score=capacity_score.quantize(Decimal(".01")),
                    park_score=park_score.quantize(Decimal(".01")),
                    matched_skills=sorted(labels.get(s, str(s)) for s in matched),
                    missing_skills=sorted(labels.get(s, str(s)) for s in missing),
                    capacity=capacity.quantize(Decimal(".01")),
                    existing_load=existing.quantize(Decimal(".01")),
                    available=available.quantize(Decimal(".01")),
                    available_after=(available - remaining).quantize(Decimal(".01"))
                    if remaining is not None
                    else None,
                    unknown_estimates=unknown,
                    park_studies=history_count,
                    park_hours=history_hours,
                    first_available=first_available,
                    projected_finish=projected_finish,
                    reasons=reasons,
                )
            )
        candidates.sort(
            key=lambda c: (
                not c.eligible,
                c.unknown_estimates > 0,
                -c.score,
                c.name.casefold(),
                str(c.user_id),
            )
        )
        warnings = [
            "Proposition indicative fondée sur les affectations actuelles ; "
            "aucune décision automatique.",
            "L’expérience sur le parc est déduite du portefeuille actuel "
            "et ne constitue pas une qualification certifiée.",
        ]
        if target.requested_end_date < first:
            warnings.append(
                "La date souhaitée est déjà dépassée : l’horizon commence au prochain jour ouvré."
            )
        result = Recommendations(
            study_id=study_id,
            reference=target.reference,
            title=target.title,
            updated_at=target.updated_at,
            current_responsible_id=target.responsible_id,
            section_id=target.section_id,
            start_date=first,
            end_date=last,
            requested_end_date=target.requested_end_date,
            remaining=remaining,
            park=park.label,
            park_priority=park.priority.value,
            study_priority=priority.label,
            capacity_weight=capacity_weight,
            park_weight=park_weight,
            warnings=warnings,
            candidates=candidates,
        )
        result.revision = hashlib.sha256(result.model_dump_json().encode()).hexdigest()
        return result

    def assign(self, study_id: UUID, decision: AssignmentDecision) -> StudyRead:
        lock_and_authorize(UserRepository(self.session), self.actor, "studies.manage")
        recommendations = self.recommend(study_id)
        if recommendations.revision != decision.revision:
            raise DomainError(
                409, "Les données ont changé. Recalculez les propositions avant de confirmer."
            )
        selected = next(
            (c for c in recommendations.candidates if c.user_id == decision.user_id), None
        )
        if selected is None or not selected.eligible:
            raise DomainError(422, "Responsable non admissible pour cette étude")
        study = self.studies.get(study_id)
        assert study is not None and selected.section_id is not None
        section = ReferenceRepository(self.session).get("sections", selected.section_id)
        if (
            not isinstance(section, Section)
            or not section.is_active
            or section.site_id != study.site_id
        ):
            raise DomainError(422, "Section absente, désactivée ou hors du bureau d’études")
        before = study_read(self.studies, study).model_dump(mode="json")
        study.section_id = selected.section_id
        study.updated_at = datetime.now(UTC)
        self.studies.set_assignment(study_id, selected.user_id, self.actor.id)
        self.session.flush()
        result = study_read(self.studies, study)
        AuditRepository(self.session).add(
            self.actor.id,
            "assigned",
            "studies",
            study_id,
            before,
            {
                **result.model_dump(mode="json"),
                "decision_reason": decision.reason,
                "recommendation_score": str(selected.score),
                "recommendation_revision": decision.revision,
            },
        )
        self.session.commit()
        return result
