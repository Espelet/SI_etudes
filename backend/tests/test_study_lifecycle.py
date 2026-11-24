from datetime import date
from decimal import Decimal

import pytest

from app.modules.studies.lifecycle import lifecycle_status


@pytest.mark.parametrize(
    "stored,validated,hours,consumed,end,expected",
    [
        ("OUVERTE", False, None, "0", None, "OUVERTE"),
        ("OUVERTE", True, None, "0", None, "A_PLANIFIER"),
        ("OUVERTE", True, "100", "100", date(2026, 9, 7), "EN_COURS"),
        ("EN_COURS", True, "100", "100.01", date(2026, 9, 7), "A_REPLANIFIER"),
        ("EN_COURS", True, "100", "10", date(2026, 9, 6), "A_REPLANIFIER"),
        ("BLOQUEE", True, "100", "200", date(2026, 9, 6), "BLOQUEE"),
        ("TERMINEE", True, "100", "200", date(2026, 9, 6), "TERMINEE"),
    ],
)
def test_single_status(
    stored: str, validated: bool, hours: str | None, consumed: str, end: date | None, expected: str
) -> None:
    assert (
        lifecycle_status(
            stored,
            validated,
            Decimal(hours) if hours else None,
            Decimal(consumed),
            end,
            date(2026, 9, 7),
        )
        == expected
    )


def test_manual_replanning_and_alphabetic_indices() -> None:
    from app.modules.studies.lifecycle import revision_label

    assert (
        lifecycle_status(
            "EN_COURS", True, Decimal(10), Decimal(0), date(2030, 1, 1), date(2026, 9, 8), True
        )
        == "A_REPLANIFIER"
    )
    assert [revision_label(i) for i in (0, 1, 25, 26, 27)] == ["A", "B", "Z", "AA", "AB"]
