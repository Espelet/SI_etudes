"""Serialize structured export values into interoperable CSV cells and tables."""

import csv
import io
import json
from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Any
from uuid import UUID


def json_value(value: object) -> object:
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, (Decimal, UUID)):
        return str(value)
    if isinstance(value, Enum):
        return value.value
    raise TypeError(f"Type non sérialisable : {type(value).__name__}")


def json_text(value: object) -> str:
    return json.dumps(value, ensure_ascii=False, default=json_value, sort_keys=True)


def cell(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, (dict, list)):
        return json_text(value)
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, str):
        # Reversible prefix, including escaping an existing leading apostrophe.
        if value.lstrip().startswith(("=", "+", "-", "@", "'")):
            return "'" + value
        return value
    return str(value)


def csv_bytes(columns: list[str], rows: list[dict[str, Any]], *, source: bool = False) -> bytes:
    stream = io.StringIO(newline="")
    writer = csv.writer(stream, delimiter=";", lineterminator="\r\n")
    writer.writerow(columns)
    for row in rows:
        values = []
        for column in columns:
            value = row.get(column)
            if source and value is None:
                values.append("\\N")
            elif source and isinstance(value, str) and value.startswith("\\"):
                values.append("\\" + value)
            else:
                values.append(cell(value))
        writer.writerow(values)
    return stream.getvalue().encode("utf-8-sig")
