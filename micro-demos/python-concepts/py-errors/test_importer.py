import unittest

from importer import (
    InvalidReading,
    MalformedRow,
    import_rows,
    parse_row,
)


class ParseRowTests(unittest.TestCase):
    def test_valid_row(self):
        reading = parse_row("north, 12.5")
        self.assertEqual(reading.sensor, "north")
        self.assertEqual(reading.celsius, 12.5)

    def test_wrong_field_count_is_malformed(self):
        with self.assertRaises(MalformedRow):
            parse_row("north")

    def test_non_numeric_value_is_invalid(self):
        with self.assertRaises(InvalidReading):
            parse_row("north, warm")

    def test_empty_sensor_is_invalid(self):
        with self.assertRaises(InvalidReading):
            parse_row(" , 12.5")

    def test_out_of_range_is_invalid(self):
        with self.assertRaises(InvalidReading):
            parse_row("north, 999")


class ImportRowsTests(unittest.TestCase):
    def test_keeps_good_rows_and_reports_bad_ones(self):
        accepted, rejected = import_rows(
            ["north, 12.5", "bad-row", "south, warm", "south, -4"]
        )

        self.assertEqual(
            [r.as_dict() for r in accepted],
            [
                {"sensor": "north", "celsius": 12.5},
                {"sensor": "south", "celsius": -4.0},
            ],
        )
        self.assertEqual([r["row"] for r in rejected], ["2", "3"])
        self.assertTrue(all(r["reason"] for r in rejected))

    def test_empty_batch(self):
        accepted, rejected = import_rows([])
        self.assertEqual(accepted, [])
        self.assertEqual(rejected, [])


if __name__ == "__main__":
    unittest.main()
