"""Database reads and persistence operations for users, roles and permissions, using the caller-
owned session.
"""

from uuid import UUID

from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

from app.modules.users.models import Role, RolePermission, User, UserProfile, UserSkill


class UserRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def lock_writes(self) -> None:
        # Serialize identity/profile mutations, including the last administrator check.
        self.session.execute(text("SELECT pg_advisory_xact_lock(101001)"))
        self.session.expire_all()

    def by_identity(self, issuer: str, subject: str) -> User | None:
        return self.session.scalar(
            select(User).where(User.issuer == issuer, User.subject == subject)
        )

    def get(self, user_id: UUID) -> User | None:
        return self.session.get(User, user_id)

    def profile(self, user_id: UUID) -> UserProfile:
        profile = self.session.get(UserProfile, user_id)
        if profile is None:
            raise RuntimeError("Missing user profile")
        return profile

    def skills(self, user_id: UUID) -> list[UUID]:
        return list(
            self.session.scalars(select(UserSkill.skill_id).where(UserSkill.user_id == user_id))
        )

    def permissions(self, role: str) -> frozenset[str]:
        return frozenset(
            self.session.scalars(
                select(RolePermission.permission_code).where(RolePermission.role_code == role)
            )
        )

    def roles(self) -> list[Role]:
        return list(self.session.scalars(select(Role).order_by(Role.code)))

    def page(self, query: str, offset: int, limit: int) -> tuple[list[User], int]:
        condition = User.display_name.icontains(query, autoescape=True)
        total = self.session.scalar(select(func.count()).select_from(User).where(condition)) or 0
        items = list(
            self.session.scalars(
                select(User)
                .where(condition)
                .order_by(User.display_name, User.id)
                .offset(offset)
                .limit(limit)
            )
        )
        return items, total

    def add(self, user: User, profile: UserProfile) -> None:
        self.session.add(user)
        self.session.flush()
        self.session.add(profile)

    def set_skills(self, user_id: UUID, skills: list[UUID]) -> None:
        existing = {s.skill_id: s.percentage for s in self.skill_allocations(user_id)}
        self.session.execute(delete(UserSkill).where(UserSkill.user_id == user_id))
        self.session.add_all(
            [
                UserSkill(user_id=user_id, skill_id=skill, percentage=existing.get(skill, 0))
                for skill in skills
            ]
        )

    def skill_allocations(self, user_id: UUID) -> list[UserSkill]:
        return list(self.session.scalars(select(UserSkill).where(UserSkill.user_id == user_id)))

    def active_administrators(self) -> int:
        return (
            self.session.scalar(
                select(func.count())
                .select_from(User)
                .join(UserProfile)
                .join(RolePermission, RolePermission.role_code == UserProfile.role_code)
                .where(User.is_active, RolePermission.permission_code == "users.manage")
            )
            or 0
        )
