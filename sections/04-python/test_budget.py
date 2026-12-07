"""Tests for the workshop budget categories."""

import unittest

from workshop_data import CATEGORIES
from budget import Category, spend_chart


class BudgetTests(unittest.TestCase):
    def test_deposit_and_balance(self) -> None:
        materials = Category(CATEGORIES[0])
        materials.deposit(40, "plywood")
        materials.deposit(10)
        self.assertEqual(materials.get_balance(), 50)
        self.assertEqual(materials.ledger[1]["description"], "")

    def test_withdraw_success_and_failure(self) -> None:
        tools = Category(CATEGORIES[1])
        tools.deposit(30, "float")
        self.assertTrue(tools.withdraw(12.5, "blades"))
        self.assertFalse(tools.withdraw(20, "extra"))
        self.assertEqual(tools.get_balance(), 17.5)
        self.assertEqual(len(tools.ledger), 2)

    def test_transfer_moves_notes_both_ways(self) -> None:
        rent = Category(CATEGORIES[2])
        tools = Category(CATEGORIES[1])
        rent.deposit(80)
        self.assertTrue(rent.transfer(25, tools))
        self.assertEqual(rent.get_balance(), 55)
        self.assertEqual(tools.get_balance(), 25)
        self.assertEqual(rent.ledger[-1]["description"], "moved to tools")
        self.assertEqual(tools.ledger[-1]["description"], "moved from rent")

    def test_transfer_rejected_when_funds_short(self) -> None:
        materials = Category(CATEGORIES[0])
        rent = Category(CATEGORIES[2])
        materials.deposit(5)
        self.assertFalse(materials.check_funds(9))
        self.assertFalse(materials.transfer(9, rent))
        self.assertEqual(materials.get_balance(), 5)
        self.assertEqual(rent.ledger, [])

    def test_string_layout(self) -> None:
        tools = Category("tools")
        tools.deposit(50, "grant")
        tools.withdraw(12.5, "blades")
        lines = str(tools).splitlines()
        self.assertEqual(lines[0], "tools".center(30, "*"))
        self.assertEqual(len(lines[0]), 30)
        self.assertEqual(lines[1], f"{'grant':<23}{'50.00':>7}")
        self.assertEqual(lines[2], f"{'blades':<23}{'-12.50':>7}")
        self.assertEqual(lines[3], "Total: 37.50")

    def test_long_description_is_clipped(self) -> None:
        rent = Category("rent")
        rent.deposit(8, "stall payment for the north bench row")
        body = str(rent).splitlines()[1]
        self.assertTrue(body.startswith("stall payment for the n"))
        self.assertEqual(len(body), 30)

    def test_spend_chart_uses_category_names(self) -> None:
        buckets = []
        for name, spent in zip(CATEGORIES, (20, 30, 50)):
            cat = Category(name)
            cat.deposit(100)
            cat.withdraw(spent)
            buckets.append(cat)
        chart = spend_chart(buckets)
        self.assertTrue(chart.startswith("Share of withdrawals\n"))
        rows = {line[:3]: line[4:] for line in chart.splitlines() if "|" in line}
        self.assertEqual(rows["100"], "          ")
        self.assertEqual(rows[" 50"], "       o  ")
        self.assertEqual(rows[" 30"], "    o  o  ")
        self.assertEqual(rows["  0"], " o  o  o  ")
        self.assertIn("\n     m  t  r  ", chart)
        self.assertIn("\n     e  l  t  ", chart)

    def test_spend_chart_zero_when_nothing_withdrawn(self) -> None:
        quiet = [Category(name) for name in CATEGORIES]
        for cat in quiet:
            cat.deposit(15, "float")
        chart = spend_chart(quiet)
        bar_rows = [line for line in chart.splitlines() if "|" in line]
        self.assertTrue(all("o" not in line for line in bar_rows if not line.startswith("  0")))
        self.assertIn("o", bar_rows[-1])

    def test_zero_and_negative_amounts_are_rejected(self) -> None:
        tools = Category(CATEGORIES[1])
        rent = Category(CATEGORIES[2])
        tools.deposit(20)
        for bad in (0, -5):
            with self.assertRaises(ValueError):
                tools.deposit(bad)
            with self.assertRaises(ValueError):
                tools.withdraw(bad)
            with self.assertRaises(ValueError):
                tools.transfer(bad, rent)
        self.assertEqual(tools.get_balance(), 20)
        self.assertEqual(len(tools.ledger), 1)
        self.assertEqual(rent.ledger, [])


if __name__ == "__main__":
    unittest.main()
