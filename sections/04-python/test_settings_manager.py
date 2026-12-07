"""Tests for the workshop configuration manager."""

import unittest

from workshop_data import DEFAULT_SETTINGS
from settings_manager import add_setting, delete_setting, update_setting, view_settings


class SettingsManagerTests(unittest.TestCase):
    def setUp(self) -> None:
        self.settings = dict(DEFAULT_SETTINGS)

    def test_add_normalises_and_stores(self) -> None:
        message = add_setting(self.settings, ("Theme", " Birch "))
        self.assertEqual(message, "Stored 'theme'.")
        self.assertEqual(self.settings["theme"], "birch")

    def test_add_rejects_duplicate(self) -> None:
        message = add_setting(self.settings, ("Units", "mm"))
        self.assertEqual(message, "'units' is already configured.")
        self.assertEqual(self.settings["units"], "cm")

    def test_add_rejects_bad_pair(self) -> None:
        self.assertEqual(add_setting(self.settings, ("", "x")), "A setting name is required.")
        self.assertEqual(
            add_setting(self.settings, "units:mm"),  # type: ignore[arg-type]
            "Expected a (key, value) pair.",
        )

    def test_update_existing(self) -> None:
        message = update_setting(self.settings, ("CURRENCY", "EUR"))
        self.assertEqual(message, "Updated 'currency'.")
        self.assertEqual(self.settings["currency"], "eur")

    def test_update_missing(self) -> None:
        before = dict(self.settings)
        message = update_setting(self.settings, ("theme", "oak"))
        self.assertEqual(message, "No setting named 'theme'.")
        self.assertEqual(self.settings, before)

    def test_delete_existing_and_missing(self) -> None:
        self.assertEqual(delete_setting(self.settings, "Language"), "Removed 'language'.")
        self.assertNotIn("language", self.settings)
        self.assertEqual(delete_setting(self.settings, "language"), "No setting named 'language'.")

    def test_view_default_settings(self) -> None:
        text = view_settings(self.settings)
        lines = text.splitlines()
        self.assertEqual(lines[0], "Stored settings")
        self.assertEqual(
            lines[1:],
            ["Units: cm", "Currency: sek", "Opening: 09:00", "Language: en"],
        )

    def test_view_empty(self) -> None:
        self.assertEqual(view_settings({}), "Stored settings")


if __name__ == "__main__":
    unittest.main()
