import unittest

from workshop_data import JOBS
from job_time import end_time


class JobTimeTests(unittest.TestCase):
    def test_shelf_job_same_day(self):
        _, start, minutes = JOBS[0]
        self.assertEqual(end_time(start, minutes), "12:45 PM")

    def test_stool_job_crosses_midnight(self):
        _, start, minutes = JOBS[1]
        self.assertEqual(end_time(start, minutes), "01:15 AM (next day)")

    def test_frame_job_rolls_to_next_day(self):
        _, start, minutes = JOBS[2]
        self.assertEqual(end_time(start, minutes), "02:35 AM (next day)")

    def test_job_spanning_several_days(self):
        self.assertEqual(
            end_time("09:00 AM", 3 * 1440 + 60), "10:00 AM (3 days later)"
        )

    def test_weekday_advances_with_days(self):
        self.assertEqual(
            end_time("11:40 PM", 95, "Monday"), "01:15 AM, Tuesday (next day)"
        )

    def test_weekday_same_day(self):
        self.assertEqual(end_time("10:15 AM", 150, "Friday"), "12:45 PM, Friday")

    def test_weekday_wraps_around_week(self):
        self.assertEqual(
            end_time("01:00 PM", 2 * 1440, "Saturday"), "01:00 PM, Monday (2 days later)"
        )

    def test_midnight_formatting(self):
        self.assertEqual(end_time("11:00 PM", 60), "12:00 AM (next day)")

    def test_rejects_bad_start(self):
        with self.assertRaises(ValueError):
            end_time("25:99 XX", 10)

    def test_rejects_each_kind_of_bad_start(self):
        for bad in ("13:00 PM", "10:60 AM", "00:30 AM", "10:15", "10:15 XM", ""):
            with self.subTest(bad=bad):
                with self.assertRaises(ValueError):
                    end_time(bad, 10)

    def test_clock_boundaries(self):
        self.assertEqual(end_time("12:00 AM", 59), "12:59 AM")
        self.assertEqual(end_time("12:59 PM", 1), "01:00 PM")
        self.assertEqual(end_time("11:59 AM", 1), "12:00 PM")
        self.assertEqual(end_time("11:59 PM", 1), "12:00 AM (next day)")

    def test_rejects_negative_minutes(self):
        with self.assertRaises(ValueError):
            end_time("10:15 AM", -5)


if __name__ == "__main__":
    unittest.main()
