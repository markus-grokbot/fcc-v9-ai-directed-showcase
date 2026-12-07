#!/usr/bin/env python3
"""Build progress_seed.sql for the progress-tracking database (progress.sql).

Inputs, all committed and public-safe:
  content/fcc-extract.json    derived counts, certificate days, project titles (scripts/derive-fcc-extract.js)
  content/progress.json       applications, requirements, improvements, snapshots
  content/focus-tags.json     tags for ?focus= deep links
  content/sections.json       showcase sections
  content/cert-projects.json  showcase pieces
  content/project-repos.json  public repositories attached to applications

Showcase item ids: section-<code>, piece-<id>, repo-<id>, and the site-* items from progress.json.
Every row is an INSERT, in dependency order, so the file loads straight after progress.sql.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

# FCC section slug (extract) -> certificate slug (extract certs), where they differ.
SECTION_CERT = {
    "quality-assurance": "quality-assurance-v7",
    "scientific-computing-with-python": "scientific-computing-with-python-v7",
    "data-analysis-with-python": "data-analysis-with-python-v7",
    "information-security": "information-security-v7",
    "machine-learning-with-python": "machine-learning-with-python-v7",
    "college-algebra-with-python": "college-algebra-with-python-v8",
}


def q(value) -> str:
    """SQL literal: NULL, a number, or a quoted string with doubled quotes."""
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def english(value) -> str:
    return value if isinstance(value, str) else value["en"]


def insert(table: str, columns: list[str], values: list) -> str:
    return f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({', '.join(q(v) for v in values)});"


def render(root: Path) -> str:
    def load(name: str):
        return json.loads((root / name).read_text(encoding="utf-8"))

    extract = load("content/fcc-extract.json")
    progress = load("content/progress.json")
    tags = load("content/focus-tags.json")["tags"]
    sections = load("content/sections.json")["sections"]
    projects = load("content/cert-projects.json")["projects"]
    repos = load("content/project-repos.json")["repos"]

    cert_slugs = {cert["id"] for cert in extract["certs"]}
    lines: list[str] = []
    for tag in tags:
        lines.append(insert("focus_tags", ["tag", "label"], [tag["tag"], tag["label"]]))
    for cert in extract["certs"]:
        lines.append(insert("fcc_certs", ["slug", "title", "track", "earned", "earned_on"],
                            [cert["id"], cert["title"], cert["track"], cert["earned"], cert["date"]]))
    for section in extract["sections"]:
        cert = SECTION_CERT.get(section["slug"], section["slug"])
        if cert not in cert_slugs:
            cert = None
        lines.append(insert("fcc_sections",
                            ["slug", "title", "cert_slug", "challenges_total", "challenges_done", "first_day", "last_day"],
                            [section["slug"], section["title"], cert, section["total"], section["completed"],
                             section["firstDay"], section["lastDay"]]))
    for section in extract["sections"]:
        for month, count in section["byMonth"].items():
            lines.append(insert("fcc_activity", ["section_slug", "month", "completed"],
                                [section["slug"], f"{month}-01", count]))
    for section in extract["sections"]:
        for project in section["projects"]:
            lines.append(insert("fcc_projects", ["section_slug", "title", "completed_on"],
                                [section["slug"], project["title"], project["date"]]))

    for application in progress["applications"]:
        lines.append(insert("applications", ["slot", "status", "title", "focus", "chosen_on"],
                            [application["slot"], application["status"], application["title"],
                             application["focus"], application["chosenOn"]]))
    for requirement in progress["requirements"]:
        lines.append(insert("job_requirements", ["id", "application_slot", "kind", "name", "focus"],
                            [requirement["id"], requirement["application"], requirement["kind"],
                             requirement["name"], requirement["focus"]]))

    items: list[tuple] = []
    for section in sections:
        rows = [p for p in projects if p["section"] == section["code"]]
        built = sum(1 for p in rows if p["showcase"]["status"] == "built")
        status = "built" if rows and built == len(rows) else "in_progress" if built else "planned"
        items.append((f"section-{section['code']}", "section", english(section["title"]), section["code"], status,
                      f"{section['n']:02d}-{section['slug']}/"))
    for project in projects:
        showcase = project["showcase"]
        status = "built" if showcase["status"] == "built" else "planned"
        items.append((f"piece-{project['id']}", "piece", english(showcase["title"]), project["section"], status,
                      showcase.get("page")))
    for repo in repos:
        items.append((f"repo-{repo['id']}", "repo", repo["title"], repo["section"], "public", repo["url"]))
    for site in progress["siteItems"]:
        items.append((site["id"], "site", site["title"], None, "built", site["path"] or None))
    for item in items:
        lines.append(insert("showcase_items", ["id", "kind", "title", "section_code", "status", "path"], list(item)))

    for improvement in progress["improvements"]:
        lines.append(insert("improvements",
                            ["id", "application_slot", "requirement_id", "item_id", "scope", "title", "status",
                             "closed_on", "commit_sha"],
                            [improvement["id"], improvement["application"], improvement["requirement"],
                             improvement["item"], improvement["scope"], improvement["title"],
                             improvement["status"], improvement["closedOn"], improvement["commit"]]))
    for snapshot in progress["snapshots"]:
        lines.append(insert("progress_snapshots", ["taken_on", "label", "closed", "total"],
                            [snapshot["takenOn"], snapshot["label"], snapshot["closed"], snapshot["total"]]))
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Write progress_seed.sql from the content files")
    parser.add_argument("--check", action="store_true", help="exit 1 when the output file differs")
    parser.add_argument("--root", help="repository root (default: two levels above this file's folder)")
    parser.add_argument("--output", help="seed SQL path")
    args = parser.parse_args(argv)
    here = Path(__file__).resolve().parent
    root = Path(args.root) if args.root else here / "../.."
    target = Path(args.output) if args.output else here / "progress_seed.sql"
    text = render(root)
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
