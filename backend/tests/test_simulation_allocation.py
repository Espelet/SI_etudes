from datetime import date
from decimal import Decimal as D
from uuid import uuid4

from app.modules.planning.capacity_analysis import CapacityMonth
from app.modules.planning.simulation_allocation import allocate


def test_priority_replaces_load_and_postpones_without_increasing_overloaded_month() -> None:
    site, skill = uuid4(), uuid4()
    rows = [
        CapacityMonth(
            site_id=site,
            site="Site",
            skill_id=skill,
            speciality="Mécanique",
            month=date(2027, m, 1),
            load=D(load),
            capacity=D(100),
        )
        for m, load in [(1, 150), (2, 80), (3, 100)]
    ]
    result, moves, deficit = allocate(
        rows,
        {(date(2027, 1, 1), "P2"): D(40)},
        {date(2027, 1, 1): D(0)},
        D(60),
        date(2027, 1, 31),
        {"P2": (2, 2)},
    )
    assert deficit == 20
    assert [r.load for r in result] == [150, 100, 100]
    assert result[0].added_hours == result[0].displaced_hours == 40
    assert sum(m.hours for m in moves if m.to_month is None) == 20
    assert sum(m.hours for m in moves if m.to_month is not None) == 20
    assert rows[0].load == 150  # input untouched
    assert sum(r.load for r in result) + 20 == sum(r.load for r in rows) + 40


def test_equal_priority_is_protected_and_free_capacity_is_used_first() -> None:
    row = CapacityMonth(
        site_id=uuid4(),
        site="Site",
        skill_id=uuid4(),
        speciality="Optique",
        month=date(2027, 1, 1),
        load=D(80),
        capacity=D(100),
    )
    result, moves, deficit = allocate([row], {}, {row.month: D(20)}, D(50), date(2027, 1, 31), {})
    assert result[0].load == 100
    assert deficit == 30
    assert not moves
