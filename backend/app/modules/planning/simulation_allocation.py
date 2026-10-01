"""Monthly, read-only priority allocation. Never changes workforce capacity."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel

from app.modules.planning.capacity_analysis import CapacityMonth


class Displacement(BaseModel):
    reference: str
    speciality: str
    from_month: date
    to_month: date | None
    hours: Decimal


class SimulationMonth(CapacityMonth):
    added_hours: Decimal = Decimal(0)
    displaced_hours: Decimal = Decimal(0)
    received_hours: Decimal = Decimal(0)


def allocate(
    rows: list[CapacityMonth],
    eligible: dict[tuple[date, str], Decimal],
    window_room: dict[date, Decimal],
    required: Decimal,
    target: date,
    priority_order: dict[str, tuple[int, int]],
) -> tuple[list[SimulationMonth], list[Displacement], Decimal]:
    """Insert demand, then rehome displaced hours strictly in later months."""
    result = [SimulationMonth(**r.model_dump()) for r in sorted(rows, key=lambda r: r.month)]
    pending: list[tuple[str, date, Decimal]] = []
    moves: list[Displacement] = []
    left = required
    for row in result:
        # An already overloaded month may substitute lower-priority work but cannot
        # grow beyond its existing load; other months stay within actual capacity.
        ceiling = max(row.capacity, row.load)
        if row.month <= target.replace(day=1) and row.month in window_room:
            free = min(max(Decimal(0), ceiling - row.load), window_room[row.month])
            added = min(left, free)
            row.load += added
            row.added_hours += added
            left -= added
            for reference in sorted(
                priority_order, key=lambda ref: priority_order[ref], reverse=True
            ):
                amount = min(left, eligible.get((row.month, reference), Decimal(0)))
                if amount <= 0:
                    continue
                pending.append((reference, row.month, amount))
                row.displaced_hours += amount
                row.added_hours += amount
                left -= amount
        # New demand has precedence; postponed work cannot return to its source month.
        for index, (reference, origin, hours) in enumerate(pending):
            if origin >= row.month or hours <= 0:
                continue
            placed = min(hours, max(Decimal(0), ceiling - row.load))
            if placed:
                row.load += placed
                row.received_hours += placed
                row.study_references = sorted(set(row.study_references) | {reference})
                moves.append(
                    Displacement(
                        reference=reference,
                        speciality=row.speciality,
                        from_month=origin,
                        to_month=row.month,
                        hours=placed,
                    )
                )
                pending[index] = (reference, origin, hours - placed)
        row.excess_hours = max(Decimal(0), row.load - row.capacity)
    for reference, origin, hours in pending:
        if hours:
            moves.append(
                Displacement(
                    reference=reference,
                    speciality=result[0].speciality,
                    from_month=origin,
                    to_month=None,
                    hours=hours,
                )
            )
    return result, moves, left
