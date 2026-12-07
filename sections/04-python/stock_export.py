"""Showcase piece: the data the front-end pages show (sections 1 and 2), produced in Python (section 4).
Combines the section 4 time arithmetic with the workshop's stock, tools and jobs, and writes one JSON file.
Run `python3 stock_export.py` to rewrite `site/data/workshop.json`; a test keeps the file and the pages in step.
"""

from __future__ import annotations

import json
from pathlib import Path

from job_time import end_time
from workshop_data import JOBS, LOW_AT, MATERIALS, TOOLS

OUTPUT = Path(__file__).resolve().parents[2] / "site" / "data" / "workshop.json"


def stock_status(quantity: int) -> str:
    """Return "out", "low" or "in stock" for a quantity."""
    if quantity < 0:
        raise ValueError("quantity must not be negative")
    if quantity == 0:
        return "out"
    return "low" if quantity <= LOW_AT else "in stock"


def build_data() -> dict:
    """Return the full data set as plain dicts and lists, in a stable order."""
    return {
        "materials": [
            {"name": name, "unit": unit, "quantity": qty, "status": stock_status(qty)}
            for name, unit, qty in MATERIALS
        ],
        "tools": [{"name": name, "use": use, "rank": rank} for name, use, rank in TOOLS],
        "jobs": [
            {"name": name, "start": start, "minutes": minutes, "end": end_time(start, minutes)}
            for name, start, minutes in JOBS
        ],
    }


def render(data: dict) -> str:
    return json.dumps(data, indent=2) + "\n"


def main() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(render(build_data()), encoding="utf-8")


if __name__ == "__main__":
    main()
