"""Build study-form reference choices restricted to the actor’s authorized scope."""

from uuid import UUID

from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.security import Actor
from app.modules.administration.repository import ReferenceRepository
from app.modules.administration.schemas import ReferenceRead
from app.modules.planning.workforce import WorkforceService
from app.modules.sites.models import Section
from app.modules.studies.schemas import StudyReferenceRead
from app.modules.studies.service import StudyService


class SkillOption(BaseModel):
    skill_id: UUID


class PersonOption(BaseModel):
    id: UUID
    name: str
    site_id: UUID | None
    section_id: UUID | None
    specialities: list[SkillOption]


class StudyOptions(BaseModel):
    sites: list[ReferenceRead]
    sections: list[ReferenceRead]
    parks: list[ReferenceRead]
    skills: list[ReferenceRead]
    priorities: list[StudyReferenceRead]
    statuses: list[StudyReferenceRead]
    people: list[PersonOption]


def creation_options(
    session: Session, actor: Actor, include_inactive: bool = False
) -> StudyOptions:
    actor.require("studies.manage")
    studies = StudyService(session, actor)
    from app.modules.planning.service import PlanningService

    site, section = PlanningService(session, actor).scope()
    repo = ReferenceRepository(session)

    def references(resource: str) -> list[ReferenceRead]:
        return [
            ReferenceRead.model_validate(r, from_attributes=True)
            for r in repo.all(resource)
            if (r.is_active or include_inactive)
            and (resource != "sites" or site is None or r.id == site)
            and (
                not isinstance(r, Section)
                or ((site is None or r.site_id == site) and (section is None or r.id == section))
            )
        ]

    return StudyOptions(
        sites=references("sites"),
        sections=references("sections"),
        parks=references("vehicle-parks"),
        skills=references("skills"),
        priorities=[p for p in studies.reference_list("priorities") if p.is_active],
        statuses=[s for s in studies.reference_list("statuses") if s.is_active],
        people=[
            PersonOption(
                id=p.id,
                name=p.name,
                site_id=p.site_id,
                section_id=p.section_id,
                specialities=[SkillOption(skill_id=s.skill_id) for s in p.specialities],
            )
            for p in WorkforceService(session, actor).page()
            if (p.active or include_inactive) and p.role in ("RESPONSABLE_PROJET", "CHEF_SECTION")
        ],
    )
