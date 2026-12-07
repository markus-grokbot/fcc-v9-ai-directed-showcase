"""Showcase piece for the freeCodeCamp project "Build an Arithmetic Formatter Project" (workshop version).

Covers fixed-width column alignment, joining several parallel strings into
rows, and returning clear validation messages for malformed problems.
"""

from __future__ import annotations


def format_quotes(lines: list[str], show_results: bool = False) -> str:
    """Arrange up to five arithmetic problems in side-by-side columns."""
    if len(lines) > 5:
        return "no more than five problems can be arranged"

    problems: list[tuple[str, str, str]] = []
    for line in lines:
        parts = line.split()
        if len(parts) != 3:
            return f"cannot read a problem from {line!r}"
        left, operator, right = parts
        if operator not in ("+", "-"):
            return f"operator must be + or -, got {operator!r}"
        if not (left.isdigit() and right.isdigit()):
            return "both operands must contain only digits"
        if len(left) > 4 or len(right) > 4:
            return "an operand may hold at most four digits"
        problems.append((left, operator, right))

    if not problems:
        return ""

    widths = [max(len(left), len(right)) + 2 for left, _, right in problems]
    tops: list[str] = []
    middles: list[str] = []
    bars: list[str] = []
    results: list[str] = []
    for (left, operator, right), width in zip(problems, widths):
        tops.append(left.rjust(width))
        middles.append(f"{operator} {right.rjust(width - 2)}")
        bars.append("-" * width)
        value = int(left) + int(right) if operator == "+" else int(left) - int(right)
        results.append(str(value).rjust(width))

    rows = [tops, middles, bars]
    if show_results:
        rows.append(results)
    return "\n".join("    ".join(row) for row in rows)
