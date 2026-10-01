"""Import ORM mappings so Alembic sees the full model registry, including otherwise
unused imports.
"""

# Import all models so Alembic sees the complete metadata.
from app.modules.administration.models import AuditLog
from app.modules.clients.models import ClientCommunication, ClientOrganization
from app.modules.documents.models import (
    DocumentDecision,
    DocumentNumber,
    DocumentType,
    DocumentVersion,
    StudyDocument,
)
from app.modules.planning.models import Capacity, MonthlyCapacity, PlanningPeriod, WeeklyReview
from app.modules.sites.models import Section, Site
from app.modules.studies.models import (
    Study,
    StudyAssignment,
    StudyPriority,
    StudyRequiredSkill,
    StudyStatus,
)
from app.modules.time_tracking.models import ActivityCategory, TimeEntry
from app.modules.users.models import (
    Permission,
    Role,
    RolePermission,
    Skill,
    User,
    UserProfile,
    UserSkill,
)
from app.modules.vehicle_parks.models import VehiclePark

__all__ = [
    "ClientOrganization",
    "ClientCommunication",
    "DocumentDecision",
    "DocumentType",
    "DocumentNumber",
    "StudyDocument",
    "DocumentVersion",
    "WeeklyReview",
    "MonthlyCapacity",
    "Capacity",
    "PlanningPeriod",
    "AuditLog",
    "Section",
    "Site",
    "Permission",
    "Role",
    "RolePermission",
    "Skill",
    "Study",
    "StudyAssignment",
    "StudyPriority",
    "StudyRequiredSkill",
    "StudyStatus",
    "ActivityCategory",
    "TimeEntry",
    "User",
    "UserProfile",
    "UserSkill",
    "VehiclePark",
]
