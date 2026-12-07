#!/usr/bin/env python3
"""Build seed.sql from the shared workshop export.

The materials, tools, and jobs come from site/data/workshop.json.
The rows below are constants in this script, in this order:

Crew roles: crew lead, bench hand, finisher.
Benches: 1, 2.
Job materials (job, material, units). Stool has none:
  shelf, Pine board, 4
  shelf, Brass screw, 1
  frame, Pine board, 2
  frame, Oak strip, 1
  frame, Linseed oil, 1
Bookings (bench, day, slot, job):
  1, 2026-03-02, 1, shelf
  1, 2026-03-02, 3, frame
  2, 2026-03-02, 2, shelf

A link or booking is written only when that job and material are in the JSON.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

CREW_ROLES = ("crew lead", "bench hand", "finisher")

BENCH_IDS = (1, 2)

JOB_MATERIALS = (
    ("shelf", "Pine board", 4),
    ("shelf", "Brass screw", 1),
    ("frame", "Pine board", 2),
    ("frame", "Oak strip", 1),
    ("frame", "Linseed oil", 1),
)

BOOKINGS = (
    (1, "2026-03-02", 1, "shelf"),
    (1, "2026-03-02", 3, "frame"),
    (2, "2026-03-02", 2, "shelf"),
)


def sql_quote(value: str) -> str:
    """Quote a string for a standard SQL literal, doubling embedded quotes."""
    return "'" + str(value).replace("'", "''") + "'"


def render(data: dict) -> str:
    materials = data["materials"]
    tools = data["tools"]
    jobs = data["jobs"]
    material_ids = {row["name"]: index for index, row in enumerate(materials, start=1)}
    job_ids = {row["name"]: index for index, row in enumerate(jobs, start=1)}
    lines = []
    for index, row in enumerate(materials, start=1):
        lines.append(
            "INSERT INTO materials (id, name, unit, quantity) VALUES "
            f"({index}, {sql_quote(row['name'])}, {sql_quote(row['unit'])}, {int(row['quantity'])});"
        )
    for row in tools:
        lines.append(
            "INSERT INTO tools (name, use, rank) VALUES "
            f"({sql_quote(row['name'])}, {sql_quote(row['use'])}, {sql_quote(row['rank'])});"
        )
    for index, row in enumerate(jobs, start=1):
        lines.append(
            "INSERT INTO jobs (id, name, start_time, minutes) VALUES "
            f"({index}, {sql_quote(row['name'])}, {sql_quote(row['start'])}, {int(row['minutes'])});"
        )
    for role in CREW_ROLES:
        lines.append(f"INSERT INTO crew (role) VALUES ({sql_quote(role)});")
    for bench_id in BENCH_IDS:
        lines.append(f"INSERT INTO benches (id) VALUES ({int(bench_id)});")
    for job_name, material_name, units in JOB_MATERIALS:
        if job_name not in job_ids or material_name not in material_ids:
            continue
        lines.append(
            "INSERT INTO job_materials (job_id, material_id, units) VALUES "
            f"({job_ids[job_name]}, {material_ids[material_name]}, {int(units)});"
        )
    for bench_id, day, slot, job_name in BOOKINGS:
        if job_name not in job_ids:
            continue
        lines.append(
            "INSERT INTO bookings (bench_id, day, slot, job_id) VALUES "
            f"({int(bench_id)}, {sql_quote(day)}, {int(slot)}, {job_ids[job_name]});"
        )
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Write seed.sql from workshop.json")
    parser.add_argument("--check", action="store_true", help="exit 1 when the output file differs")
    parser.add_argument("--input", help="workshop JSON path")
    parser.add_argument("--output", help="seed SQL path")
    args = parser.parse_args(argv)
    here = Path(__file__).resolve().parent
    source = Path(args.input) if args.input else here / "../../site/data/workshop.json"
    target = Path(args.output) if args.output else here / "seed.sql"
    text = render(json.loads(source.read_text(encoding="utf-8")))
    if args.check:
        current = target.read_text(encoding="utf-8") if target.exists() else ""
        if current != text:
            print(f"{target} is out of date", file=sys.stderr)
            return 1
        return 0
    target.write_text(text, encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
