"""Authoritative study proposal, review and transfer workflow."""

from datetime import UTC, date, datetime
from typing import Any, Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.studies.lifecycle import revision_label
from app.modules.studies.schemas import StudyPlanningWrite, StudyRead
from app.modules.studies.service import StudyService
from app.modules.users.repository import UserRepository


class WorkflowWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    action: Literal["block", "unblock", "complete", "replan", "approve", "reject", "transfer"]
    comment: str = Field(default="", max_length=4000)
    request_id: UUID | None = None
    site_id: UUID | None = None


class WorkflowService:
    def __init__(self, session: Session, actor: Actor):
        self.session, self.actor = session, actor
        self.service = StudyService(session, actor)

    def read(self, study_id: UUID) -> dict[str, Any]:
        current = self.service.get(study_id)
        study = self.service.studies.get(study_id)
        assert study is not None
        history = [dict(event) for event in (study.workflow_history or [])]
        for event in history:
            if event["kind"] == "transfer":
                for key in ("previous_site", "site"):
                    if not event.get(f"{key}_label") and event.get(key):
                        site = self.service.references.get("sites", UUID(event[key]))
                        event[f"{key}_label"] = site.label if site else event[key]
        pending = history[-1] if history and history[-1]["stage"] in ("section", "local") else None
        actions = []
        role = self.actor.role_code
        own = self.service.studies.is_responsible(self.actor.id, study_id)
        if pending:
            expected = "CHEF_SECTION" if pending["stage"] == "section" else "PILOTE_LOCAL"
            if role in (expected, "ADMIN"):
                actions = ["approve", "reject"]
        elif current.status_code != "TERMINEE":
            if own and role in ("RESPONSABLE_PROJET", "CHEF_SECTION", "ADMIN"):
                if current.status_code == "BLOQUEE":
                    actions.append("unblock")
                if current.status_code in ("A_PLANIFIER", "A_REPLANIFIER", "EN_COURS"):
                    actions += ["plan", "block"]
                if current.status_code in ("EN_COURS", "A_REPLANIFIER"):
                    actions += ["complete", "replan"]
        if (
            current.site_id is not None
            and current.status_code != "TERMINEE"
            and role in ("PILOTE_CENTRAL", "ADMIN")
        ):
            actions.append("transfer")
        return {
            "study": current.model_dump(mode="json"),
            "history": history,
            "pending": pending,
            "actions": actions,
            "index": revision_label(study.planning_index or 0),
        }

    def save(
        self, study_id: UUID, before: StudyRead, history: list[dict[str, Any]], action: str
    ) -> None:
        study = self.service.studies.get(study_id)
        assert study is not None
        study.workflow_history = history
        study.updated_at = datetime.now(UTC)
        self.session.flush()
        self.service.audit.add(
            self.actor.id,
            action,
            "studies",
            study_id,
            before.model_dump(mode="json"),
            {"study": self.service.get(study_id).model_dump(mode="json"), "event": history[-1]},
        )
        self.session.commit()

    def lock(self) -> None:
        permission = (
            "studies.manage"
            if "studies.manage" in self.actor.permissions
            else "studies.read.assigned"
        )
        lock_and_authorize(UserRepository(self.session), self.actor, permission)

    def propose_plan(self, study_id: UUID, payload: StudyPlanningWrite) -> StudyRead:
        self.lock()
        state = self.read(study_id)
        if "plan" not in state["actions"]:
            raise DomainError(403, "Planification réservée au RP affecté, sans demande en attente")
        before = self.service.get(study_id)
        study = self.service.studies.get(study_id)
        assert study is not None
        current_replanning = study.planned_end_date is not None or study.replan_required
        replanning = current_replanning or any(
            e["kind"] in ("plan", "legacy") and e["stage"] in ("approved", "imported")
            for e in state["history"]
        )
        if replanning and not payload.comment.strip():
            raise DomainError(422, "Expliquez la replanification")
        if (
            payload.planned_end_date < max(date.today(), before.start_date)
            or payload.planned_hours < before.consumed_hours
        ):
            raise DomainError(422, "Le plan doit couvrir le consommé et une échéance non dépassée")
        event = {
            "id": str(uuid4()),
            "kind": "plan",
            "stage": "section",
            "at": datetime.now(UTC).isoformat(),
            "author": str(self.actor.id),
            "comment": payload.comment.strip(),
            "client_comment": payload.client_comment.strip(),
            "hours": str(payload.planned_hours),
            "end": payload.planned_end_date.isoformat(),
            "index": (study.planning_index or 0) + int(replanning),
        }
        study.replan_required = current_replanning
        self.save(study_id, before, [*state["history"], event], "plan_proposed")
        return self.service.get(study_id)

    def act(self, study_id: UUID, payload: WorkflowWrite) -> dict[str, Any]:
        self.lock()
        state = self.read(study_id)
        if payload.action not in state["actions"]:
            raise DomainError(403, "Action non autorisée à cette étape")
        before = self.service.get(study_id)
        study = self.service.studies.get(study_id)
        assert study is not None
        history = state["history"]
        event: dict[str, Any] = {
            "id": str(uuid4()),
            "kind": payload.action,
            "stage": "section",
            "author": str(self.actor.id),
            "at": datetime.now(UTC).isoformat(),
            "comment": payload.comment,
        }

        def status(code: str) -> None:
            study.status_id = next(s.id for s in self.service.studies.statuses() if s.code == code)

        if payload.action in ("approve", "reject"):
            pending = state["pending"]
            if not pending or str(payload.request_id) != pending["id"]:
                raise DomainError(409, "La demande a changé ; rechargez la fiche")
            event = {
                **pending,
                "decisions": [
                    *pending.get("decisions", []),
                    {
                        "actor": str(self.actor.id),
                        "at": event["at"],
                        "action": payload.action,
                        "stage": pending["stage"],
                        "comment": payload.comment,
                    },
                ],
            }
            if payload.action == "reject":
                if not payload.comment:
                    raise DomainError(422, "Le motif du refus est obligatoire")
                event["stage"] = "rejected"
            elif pending["stage"] == "section" and pending["kind"] not in ("block", "unblock"):
                event["stage"] = "local"
            else:
                event["stage"] = "approved"
                if pending["kind"] == "plan":
                    from decimal import Decimal

                    if (
                        date.fromisoformat(pending["end"]) < date.today()
                        or Decimal(pending["hours"]) < study.consumed_hours
                    ):
                        raise DomainError(
                            422, "La proposition est dépassée ; refusez-la pour correction"
                        )
                    study.planned_hours = Decimal(pending["hours"])
                    study.planned_end_date = date.fromisoformat(pending["end"])
                    if study.organization_id is not None:
                        from app.modules.clients.models import ClientCommunication

                        study.communicated_end_date = study.planned_end_date
                        if pending.get("client_comment"):
                            self.session.add(
                                ClientCommunication(
                                    study_id=study.id,
                                    author_id=self.actor.id,
                                    comment=pending["client_comment"],
                                )
                            )
                    study.planning_index = pending["index"]
                    study.replan_required = False
                    status("EN_COURS")
                elif pending["kind"] == "block":
                    study.block_reason = pending["comment"]
                    status("BLOQUEE")
                elif pending["kind"] == "unblock":
                    study.block_reason = ""
                    status("OUVERTE")
                elif pending["kind"] == "complete":
                    status("TERMINEE")
            event["proposal_id"] = pending.get("proposal_id", pending["id"])
            event["id"] = str(uuid4())
            history = [*history[:-1], event]
        elif payload.action == "transfer":
            target = (
                self.service.references.get("sites", payload.site_id) if payload.site_id else None
            )
            if target is None or not target.is_active or payload.site_id == study.site_id:
                raise DomainError(422, "Choisissez un autre site actif")
            assert study.site_id is not None
            source = self.service.references.get("sites", study.site_id)
            event.update(
                stage="approved",
                previous_site_label=source.label if source else str(study.site_id),
                site_label=target.label,
                previous_site=str(study.site_id),
                site=str(payload.site_id),
                previous_plan={
                    "hours": str(study.planned_hours),
                    "end": str(study.planned_end_date),
                    "index": study.planning_index,
                },
            )
            study.site_id = target.id
            study.section_id = None
            self.service.studies.clear_assignment(study_id)
            study.planned_hours = None
            study.planned_end_date = None
            study.validated_at = study.validated_at or datetime.now(UTC)
            study.replan_required = False
            study.block_reason = ""
            status("A_PLANIFIER")
            if state["pending"]:
                history = [
                    *history[:-1],
                    {
                        **state["pending"],
                        "stage": "cancelled",
                        "cancel_reason": "Changement de site",
                    },
                ]
            history = [*history, event]
        else:
            if payload.action in ("block", "unblock", "replan") and not payload.comment:
                raise DomainError(422, "Le commentaire explicatif est obligatoire")
            if payload.action == "replan":
                study.replan_required = True
                event["stage"] = "approved"
            history = [*history, event]
        self.save(study_id, before, history, f"workflow_{payload.action}")
        return self.read(study_id)
