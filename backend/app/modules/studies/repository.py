"""Database reads and persistence operations for studies, assignments and planning, using the
caller-owned session.
"""

from uuid import UUID

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.modules.studies.distribution import StudySkillShare
from app.modules.studies.models import (
    Study,
    StudyAssignment,
    StudyPriority,
    StudyRequiredSkill,
    StudyStatus,
)
from app.modules.users.models import User, UserProfile, UserSkill


class StudyRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get(self, study_id: UUID) -> Study | None:
        return self.session.get(Study, study_id)

    def next_reference_number(self, month: str) -> int:
        return int(
            self.session.execute(
                text("""INSERT INTO study_reference_counters(month, value)
            VALUES (:month, 1) ON CONFLICT (month) DO UPDATE
            SET value = study_reference_counters.value + 1 RETURNING value"""),
                {"month": month},
            ).scalar_one()
        )

    def assignment(self, study_id: UUID) -> StudyAssignment | None:
        return self.session.scalar(
            select(StudyAssignment).where(StudyAssignment.study_id == study_id)
        )

    def skills(self, study_id: UUID) -> list[UUID]:
        return list(
            self.session.scalars(
                select(StudyRequiredSkill.skill_id).where(StudyRequiredSkill.study_id == study_id)
            )
        )

    def page(
        self,
        actor_id: UUID,
        can_manage: bool,
        query: str,
        offset: int,
        limit: int,
        site_id: UUID | None = None,
        section_id: UUID | None = None,
    ) -> tuple[list[Study], int]:
        filters = [Study.title.icontains(query, autoescape=True)]
        if section_id:
            filters.append(Study.section_id == section_id)
        if site_id:
            filters.append(Study.site_id == site_id)
        if not can_manage:
            filters.append(
                Study.id.in_(
                    select(StudyAssignment.study_id).where(
                        StudyAssignment.responsible_id == actor_id
                    )
                )
            )
        total = self.session.scalar(select(func.count()).select_from(Study).where(*filters)) or 0
        items = list(
            self.session.scalars(
                select(Study)
                .where(*filters)
                .order_by(Study.updated_at.desc(), Study.id)
                .offset(offset)
                .limit(limit)
            )
        )
        return items, total

    def statuses(self) -> list[StudyStatus]:
        return list(
            self.session.scalars(
                select(StudyStatus).order_by(StudyStatus.sort_order, StudyStatus.code)
            )
        )

    def priorities(self) -> list[StudyPriority]:
        return list(
            self.session.scalars(
                select(StudyPriority).order_by(StudyPriority.rank.desc(), StudyPriority.code)
            )
        )

    def distribution(self, study_id: UUID) -> list[StudySkillShare]:
        rows = self.session.scalars(
            select(StudyRequiredSkill)
            .where(
                StudyRequiredSkill.study_id == study_id, StudyRequiredSkill.percentage.is_not(None)
            )
            .order_by(StudyRequiredSkill.skill_id)
        )
        return [
            StudySkillShare(skill_id=r.skill_id, percentage=r.percentage)
            for r in rows
            if r.percentage is not None
        ]

    def set_distribution(self, study_id: UUID, shares: list[StudySkillShare]) -> None:
        self.session.query(StudyRequiredSkill).filter(
            StudyRequiredSkill.study_id == study_id
        ).delete()
        self.session.add_all(
            [
                StudyRequiredSkill(study_id=study_id, skill_id=s.skill_id, percentage=s.percentage)
                for s in shares
            ]
        )

    def set_skills(self, study_id: UUID, skill_ids: list[UUID]) -> None:
        previous = {s.skill_id: s.percentage for s in self.distribution(study_id)}
        self.session.query(StudyRequiredSkill).filter(
            StudyRequiredSkill.study_id == study_id
        ).delete()
        self.session.add_all(
            [
                StudyRequiredSkill(
                    study_id=study_id, skill_id=skill_id, percentage=previous.get(skill_id)
                )
                for skill_id in skill_ids
            ]
        )

    def clear_assignment(self, study_id: UUID) -> None:
        assignment = self.assignment(study_id)
        if assignment is not None:
            self.session.delete(assignment)

    def set_assignment(self, study_id: UUID, responsible_id: UUID, assigned_by_id: UUID) -> None:
        assignment = self.assignment(study_id)
        if assignment is None:
            self.session.add(
                StudyAssignment(
                    study_id=study_id, responsible_id=responsible_id, assigned_by_id=assigned_by_id
                )
            )
        else:
            assignment.responsible_id = responsible_id
            assignment.assigned_by_id = assigned_by_id

    def is_responsible(self, user_id: UUID, study_id: UUID) -> bool:
        return (
            self.session.scalar(
                select(StudyAssignment.id).where(
                    StudyAssignment.study_id == study_id, StudyAssignment.responsible_id == user_id
                )
            )
            is not None
        )

    def responsible_is_valid(self, user_id: UUID, site_id: UUID, section_id: UUID) -> bool:
        return (
            self.session.scalar(
                select(User.id)
                .join(UserProfile)
                .where(
                    User.id == user_id,
                    User.is_active,
                    UserProfile.role_code.in_(("RESPONSABLE_PROJET", "CHEF_SECTION")),
                    UserProfile.site_id == site_id,
                    UserProfile.section_id == section_id,
                )
            )
            is not None
        )

    def user_skills(self, user_id: UUID) -> set[UUID]:
        return set(
            self.session.scalars(select(UserSkill.skill_id).where(UserSkill.user_id == user_id))
        )
