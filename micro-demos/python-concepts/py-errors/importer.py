"""Synthetic temperature-log importer (concept prototype: py-errors).

Demonstrates: a small custom exception hierarchy, EAFP parsing, and a
fail-closed import that keeps good rows and rejects bad ones with reasons.
No network, no third-party packages, synthetic fixtures only.
"""

from __future__ import annotations

from dataclasses import dataclass


class ImportProblem(Exception):
    """Base class for problems within one log row."""


class MalformedRow(ImportProblem):
    """The row does not have the expected three fields."""


class InvalidReading(ImportProblem):
    """Fields parsed but the values are not a usable reading."""


@dataclass(frozen=True)
class Reading:
    sensor: str
    celsius: float

    def as_dict(self) -> dict[str, object]:
        return {"sensor": self.sensor, "celsius": self.celsius}


def parse_row(raw: str) -> Reading:
    """Parse "sensor,celsius" or raise ImportProblem.

    EAFP: try the split/index conversions and translate the concrete
    failures into the domain exception, rather than pre-validating every
    character.
    """
    try:
        sensor, value = raw.split(",")
    except ValueError as exc:
        raise MalformedRow(f"expected 2 fields, got {raw!r}") from exc

    sensor = sensor.strip()
    if not sensor:
        raise InvalidReading("empty sensor name")

    try:
        celsius = float(value)
    except ValueError as exc:
        raise InvalidReading(f"not a number: {value!r}") from exc

    if not (-90.0 <= celsius <= 60.0):
        raise InvalidReading(f"out of range: {celsius}")

    return Reading(sensor=sensor, celsius=celsius)


def import_rows(rows: list[str]) -> tuple[list[Reading], list[dict[str, str]]]:
    """Import many rows, returning (accepted, rejected).

    Fail closed per row: a bad row never aborts the batch and never becomes
    a partial Reading; it is recorded with its reason instead.
    """
    accepted: list[Reading] = []
    rejected: list[dict[str, str]] = []

    for index, raw in enumerate(rows, start=1):
        try:
            accepted.append(parse_row(raw))
        except ImportProblem as exc:
            rejected.append({"row": str(index), "reason": str(exc)})

    return accepted, rejected
