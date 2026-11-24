from types import SimpleNamespace
from unittest.mock import Mock, patch
from uuid import uuid4

import pytest

from app.core.errors import DomainError
from app.core.security import Actor
from app.modules.planning.service import PlanningService
from app.modules.sites.models import Section


def test_section_manager_scope_is_mandatory_and_cannot_be_overridden() -> None:
    site, section_id = uuid4(), uuid4()
    actor = Actor(uuid4(), frozenset({"planning.manage"}), "CHEF_SECTION", "CHEF_SECTION")
    section = Section(id=section_id, site_id=site)
    profile = SimpleNamespace(site_id=site, section_id=section_id)
    with (
        patch("app.modules.planning.service.UserRepository.profile", return_value=profile),
        patch(
            "app.modules.administration.repository.ReferenceRepository.get", return_value=section
        ),
    ):
        service = PlanningService(Mock(), actor)
        assert service.scope() == (site, section_id)
        with pytest.raises(DomainError) as error:
            service.scope(uuid4())
        assert error.value.status == 403
        profile.section_id = None
        with pytest.raises(DomainError):
            service.scope()
