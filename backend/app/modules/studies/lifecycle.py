"""Single lifecycle calculation, including time-dependent replanning."""

from datetime import date
from decimal import Decimal

LABELS = {
    "OUVERTE": "Ouvert",
    "A_PLANIFIER": "À planifier",
    "EN_COURS": "En cours",
    "A_REPLANIFIER": "À replanifier",
    "BLOQUEE": "Bloquée",
    "TERMINEE": "Terminée",
}


def lifecycle_status(
    stored: str,
    validated: bool,
    planned: Decimal | None,
    consumed: Decimal,
    end: date | None,
    today: date,
    replan_required: bool = False,
) -> str:
    if stored in ("TERMINEE", "BLOQUEE"):
        return stored
    if not validated:
        return "OUVERTE"
    if replan_required:
        return "A_REPLANIFIER"
    if planned is None or end is None:
        return "A_PLANIFIER"
    if consumed > planned or today > end:
        return "A_REPLANIFIER"
    return "EN_COURS"


def revision_label(index: int) -> str:
    result = ""
    index += 1
    while index:
        index, remainder = divmod(index - 1, 26)
        result = chr(65 + remainder) + result
    return result
