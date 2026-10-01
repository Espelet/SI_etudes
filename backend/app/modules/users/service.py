"""Coordinate validation, permissions and domain operations for users, roles and permissions."""

from uuid import UUID, uuid4

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import DomainError
from app.core.security import Actor, lock_and_authorize
from app.modules.administration.repository import AuditRepository, ReferenceRepository
from app.modules.sites.models import Section
from app.modules.users.models import User, UserProfile
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import MeRead, RoleRead, UserPage, UserRead, UserWrite


def user_read(users: UserRepository, user: User) -> UserRead:
    profile = users.profile(user.id)
    return UserRead(
        id=user.id,
        issuer=user.issuer,
        subject=user.subject,
        display_name=user.display_name,
        email=user.email,
        is_active=user.is_active,
        role_code=profile.role_code,
        organization_id=profile.organization_id,
        site_id=profile.site_id,
        section_id=profile.section_id,
        skill_ids=users.skills(user.id),
    )


class UserService:
    def __init__(self, session: Session, actor: Actor, issuer: str) -> None:
        self.session, self.actor, self.issuer = session, actor, issuer
        self.users, self.references = UserRepository(session), ReferenceRepository(session)
        self.audit = AuditRepository(session)

    def prepare_test_data(self, settings: Settings) -> dict[str, int]:
        if not settings.role_testing_enabled or self.actor.actual_role_code != "ADMIN":
            raise DomainError(403, "Données de test réservées à l’administrateur en développement")
        # Provisioning rechecks the real, active administrator under the write lock.
        from app.seed_demo import provision

        user = self.users.get(self.actor.id)
        if user is None:
            raise DomainError(403, "Compte non habilité")
        try:
            return {"created": provision(self.session, settings, user.subject)}
        except ValueError as error:
            raise DomainError(403, str(error)) from error

    def me(self) -> MeRead:
        self.actor.require("users.self")
        user = self.users.get(self.actor.id)
        if user is None:
            raise DomainError(404, "Utilisateur introuvable")
        return MeRead(
            **user_read(self.users, user).model_dump(exclude={"role_code"}),
            role_code=self.actor.role_code,
            permissions=sorted(self.actor.permissions),
            actual_role_code=self.actor.actual_role_code,
            effective_role_code=self.actor.role_code,
            role_testing_enabled=self.actor.can_test_roles,
            testable_roles=(
                [RoleRead(code=role.code, label=role.label) for role in self.users.roles()]
                if self.actor.can_test_roles
                else []
            ),
        )

    def page(self, query: str, offset: int, limit: int) -> UserPage:
        self.actor.require("users.read")
        items, total = self.users.page(query, offset, limit)
        return UserPage(items=[user_read(self.users, user) for user in items], total=total)

    def roles(self) -> list[RoleRead]:
        self.actor.require("users.manage")
        return [RoleRead(code=role.code, label=role.label) for role in self.users.roles()]

    def validate_profile(self, payload: UserWrite) -> None:
        from app.modules.clients.repository import ClientRepository

        if payload.role_code == "SUPER_CLIENT" and (
            payload.organization_id or payload.site_id or payload.section_id or payload.skill_ids
        ):
            raise DomainError(422, "Le Super Client est transverse, sans rattachement interne")
        if payload.role_code == "CLIENT":
            org = ClientRepository(self.session).organization(payload.organization_id)
            if org is None or not org.is_active:
                raise DomainError(422, "Un organisme Client actif est obligatoire")
            if payload.site_id or payload.section_id or payload.skill_ids:
                raise DomainError(422, "Le Client est rattaché à un organisme, pas à une équipe")
        elif payload.organization_id is not None:
            raise DomainError(422, "Le rattachement organisme est réservé au profil Client")
        if payload.role_code not in {role.code for role in self.users.roles()}:
            raise DomainError(422, "Profil inconnu")
        for resource, value in [
            ("sites", payload.site_id),
            ("sections", payload.section_id),
            *[("skills", s) for s in payload.skill_ids],
        ]:
            if value is not None:
                item = self.references.get(resource, value)
                if item is None or not item.is_active:
                    raise DomainError(422, "Rattachement ou compétence absent ou désactivé")
        if payload.role_code == "CHEF_SECTION" and (
            payload.site_id is None or payload.section_id is None
        ):
            raise DomainError(422, "Le chef de section doit être rattaché à un site et une section")
        if payload.section_id:
            section = self.references.get("sections", payload.section_id)
            if not isinstance(section, Section) or section.site_id != payload.site_id:
                raise DomainError(422, "La section doit appartenir au site sélectionné")

    def save(self, payload: UserWrite, user_id: UUID | None = None) -> UserRead:
        lock_and_authorize(self.users, self.actor, "users.manage")
        self.validate_profile(payload)
        user = self.users.get(user_id) if user_id else None
        if user_id and user is None:
            raise DomainError(404, "Utilisateur introuvable")
        before = user_read(self.users, user).model_dump(mode="json") if user else None
        if user and payload.subject != user.subject:
            raise DomainError(422, "L'identifiant de connexion ne peut pas être modifié")
        if user and user.is_active:
            current_permissions = self.users.permissions(self.users.profile(user.id).role_code)
            future_permissions = self.users.permissions(payload.role_code)
            if "users.manage" in current_permissions and (
                not payload.is_active or "users.manage" not in future_permissions
            ):
                if self.users.active_administrators() <= 1:
                    raise DomainError(409, "Le dernier administrateur actif doit être conservé")
        if not self.issuer:
            raise DomainError(503, "La connexion n'est pas configurée")
        try:
            if user is None:
                user = User(
                    id=uuid4(),
                    issuer=self.issuer,
                    subject=payload.subject,
                    display_name=payload.display_name,
                    email=payload.email,
                    is_active=payload.is_active,
                )
                profile = UserProfile(user_id=user.id, role_code=payload.role_code)
                self.users.add(user, profile)
            else:
                profile = self.users.profile(user.id)
                user.display_name, user.email, user.is_active = (
                    payload.display_name,
                    payload.email,
                    payload.is_active,
                )
            profile.organization_id = payload.organization_id
            profile.role_code = payload.role_code
            profile.site_id, profile.section_id = (
                payload.site_id,
                payload.section_id,
            )
            self.users.set_skills(user.id, payload.skill_ids)
            self.session.flush()
            result = user_read(self.users, user)
            after = result.model_dump(mode="json")
            if before != after:
                self.audit.add(
                    self.actor.id,
                    "created" if before is None else "updated",
                    "users",
                    user.id,
                    before,
                    after,
                )
            self.session.commit()
            return result
        except IntegrityError as exc:
            self.session.rollback()
            raise DomainError(409, "Identité déjà enregistrée ou données incohérentes") from exc
