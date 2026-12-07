"""Showcase piece for the freeCodeCamp project "Build a Time Calculator Project" (workshop version).

Covers modular arithmetic on minutes, 12-hour clock formatting with
AM/PM, day roll-over markers, and optional weekday tracking.
"""

from __future__ import annotations

WEEKDAYS = (
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
)


def _parse_start(start: str) -> tuple[int, int]:
    try:
        clock, period = start.strip().upper().split()
        hour_text, minute_text = clock.split(":")
        hour = int(hour_text)
        minute = int(minute_text)
    except ValueError as exc:
        raise ValueError(f"start time should look like '10:15 AM', got {start!r}") from exc
    if period not in ("AM", "PM"):
        raise ValueError(f"unknown period {period!r}; use AM or PM")
    if not 1 <= hour <= 12:
        raise ValueError("hour must be between 1 and 12")
    if not 0 <= minute <= 59:
        raise ValueError("minute must be between 0 and 59")
    return (hour % 12 + (12 if period == "PM" else 0)), minute


def end_time(start: str, minutes: int, weekday: str | None = None) -> str:
    """Return the 12-hour clock time reached after adding ``minutes``."""
    if minutes < 0:
        raise ValueError("minutes must not be negative")
    hour24, minute = _parse_start(start)
    total = hour24 * 60 + minute + minutes
    days, remainder = divmod(total, 1440)
    end_hour24, end_minute = divmod(remainder, 60)
    period = "AM" if end_hour24 < 12 else "PM"
    display_hour = end_hour24 % 12 or 12
    stamp = f"{display_hour:02d}:{end_minute:02d} {period}"

    if weekday is not None:
        proper = weekday.strip().capitalize()
        if proper not in WEEKDAYS:
            raise ValueError(f"unknown weekday {weekday!r}")
        stamp += f", {WEEKDAYS[(WEEKDAYS.index(proper) + days) % 7]}"

    if days == 1:
        stamp += " (next day)"
    elif days > 1:
        stamp += f" ({days} days later)"
    return stamp
