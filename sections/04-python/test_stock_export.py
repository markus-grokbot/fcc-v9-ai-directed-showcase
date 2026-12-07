"""Tests for the data export that feeds the section 1 and 2 pages."""

import re
import unittest
from pathlib import Path

from stock_export import OUTPUT, build_data, render, stock_status

SITE = OUTPUT.parents[1]


class StockExportTests(unittest.TestCase):
    def test_status_boundaries(self) -> None:
        self.assertEqual([stock_status(q) for q in (0, 1, 3, 4)], ["out", "low", "low", "in stock"])
        with self.assertRaises(ValueError):
            stock_status(-1)

    def test_jobs_get_end_times_from_the_time_calculator(self) -> None:
        jobs = {job["name"]: job["end"] for job in build_data()["jobs"]}
        self.assertEqual(jobs["shelf"], "12:45 PM")
        self.assertEqual(jobs["stool"], "01:15 AM (next day)")
        self.assertTrue(jobs["frame"].endswith("(next day)"))

    def test_committed_json_matches_the_export(self) -> None:
        self.assertEqual(OUTPUT.read_text(encoding="utf-8"), render(build_data()))

    def test_stock_list_page_shows_the_same_materials(self) -> None:
        html = (SITE / "01-responsive-web-design" / "stock-list" / "index.html").read_text(encoding="utf-8")
        names = re.findall(r"<th scope=\"row\">([^<]+)</th>", html)
        self.assertEqual(names, [m["name"] for m in build_data()["materials"]])
        for item in build_data()["materials"]:
            self.assertIn(f'data-status="{item["status"]}"', html)

    def test_tool_cards_page_shows_the_same_tools(self) -> None:
        html = (SITE / "01-responsive-web-design" / "tool-cards" / "index.html").read_text(encoding="utf-8")
        self.assertEqual(re.findall(r"<h2>([^<]+)</h2>", html), [t["name"] for t in build_data()["tools"]])


if __name__ == "__main__":
    unittest.main()
