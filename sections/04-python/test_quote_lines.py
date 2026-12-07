import unittest

from workshop_data import QUOTE_LINES
from quote_lines import format_quotes


class QuoteLinesTests(unittest.TestCase):
    def test_arranges_all_problems(self):
        out = format_quotes(QUOTE_LINES)
        rows = out.split("\n")
        self.assertEqual(len(rows), 3)
        self.assertTrue(rows[0].strip().startswith("32"))
        self.assertIn("3801", rows[0])
        self.assertIn("698", rows[1])
        self.assertTrue(all(set(row) <= set("0123456789 -+") for row in rows))

    def test_exact_layout_of_two_problems(self):
        out = format_quotes(["32 + 698", "3801 - 2"], show_results=True)
        self.assertEqual(
            out.split("\n"),
            ["   32      3801", "+ 698    -    2", "-----    ------", "  730      3799"],
        )

    def test_dash_row_matches_column_widths(self):
        out = format_quotes(["32 + 698", "3801 - 2"])
        bars = out.split("\n")[2]
        self.assertEqual([len(part) for part in bars.split("    ")], [5, 6])

    def test_results_are_shown_when_requested(self):
        out = format_quotes(["32 + 698", "3801 - 2"], show_results=True)
        lines = out.split("\n")
        self.assertEqual(len(lines), 4)
        self.assertIn("730", lines[3])
        self.assertIn("3799", lines[3])

    def test_too_many_problems_is_reported(self):
        out = format_quotes(["1 + 1"] * 6)
        self.assertIn("five", out)

    def test_bad_operator_is_reported(self):
        out = format_quotes(["4 * 3"])
        self.assertIn("+ or -", out)

    def test_non_digit_operand_is_reported(self):
        out = format_quotes(["4x + 3"])
        self.assertIn("digits", out)

    def test_operand_too_long_is_reported(self):
        out = format_quotes(["12345 + 1"])
        self.assertIn("four digits", out)

    def test_single_problem_alignment(self):
        self.assertEqual(format_quotes(["7 - 2"]), "  7\n- 2\n---")
        self.assertEqual(format_quotes(["7 - 2"], True), "  7\n- 2\n---\n  5")


if __name__ == "__main__":
    unittest.main()
