"""Showcase piece for the freeCodeCamp project "Build a User Configuration Manager" (workshop version).
Keeps workshop preferences in one dictionary.
Adding, updating, and deleting each return a status string.
Keys and values are stored in lowercase, and the view lists every pair.
"""

from __future__ import annotations


def _parse_pair(pair: tuple[str, str]) -> tuple[str, str] | str:
    if not isinstance(pair, tuple) or len(pair) != 2:
        return "Expected a (key, value) pair."
    key = str(pair[0]).strip().lower()
    value = str(pair[1]).strip().lower()
    if not key:
        return "A setting name is required."
    return key, value


def add_setting(settings: dict[str, str], pair: tuple[str, str]) -> str:
    parsed = _parse_pair(pair)
    if isinstance(parsed, str):
        return parsed
    key, value = parsed
    if key in settings:
        return f"'{key}' is already configured."
    settings[key] = value
    return f"Stored '{key}'."


def update_setting(settings: dict[str, str], pair: tuple[str, str]) -> str:
    parsed = _parse_pair(pair)
    if isinstance(parsed, str):
        return parsed
    key, value = parsed
    if key not in settings:
        return f"No setting named '{key}'."
    settings[key] = value
    return f"Updated '{key}'."


def delete_setting(settings: dict[str, str], key: str) -> str:
    name = str(key).strip().lower()
    if not name or name not in settings:
        return f"No setting named '{name}'."
    del settings[name]
    return f"Removed '{name}'."


def view_settings(settings: dict[str, str]) -> str:
    lines = ["Stored settings"]
    for key, value in settings.items():
        lines.append(f"{str(key).capitalize()}: {value}")
    return "\n".join(lines)
