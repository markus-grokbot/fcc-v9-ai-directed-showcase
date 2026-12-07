import unittest

from catalogue import Film, Media, Series, catalogue_lines


class MediaTests(unittest.TestCase):
    def test_abstract_base_is_not_instantiable(self):
        with self.assertRaises(TypeError):
            Media("x", 1)  # type: ignore[abstract]

    def test_title_is_read_only(self):
        film = Film("Synthetic Short", 12, "A. Director")
        with self.assertRaises(AttributeError):
            film.title = "Changed"  # type: ignore[misc]

    def test_rejects_empty_title(self):
        with self.assertRaises(ValueError):
            Film("  ", 12, "A. Director")

    def test_rejects_negative_minutes(self):
        with self.assertRaises(ValueError):
            Film("Synthetic Short", -1, "A. Director")


class PolymorphismTests(unittest.TestCase):
    def test_each_subtype_describes_itself(self):
        entries: list[Media] = [
            Film("Synthetic Short", 12, "A. Director"),
            Series("Synthetic Series", 30, 4),
        ]
        self.assertEqual(
            catalogue_lines(entries),
            [
                "Film: Synthetic Short (12 min, dir. A. Director)",
                "Series: Synthetic Series (4 episodes)",
            ],
        )

    def test_series_requires_an_episode(self):
        with self.assertRaises(ValueError):
            Series("Empty Series", 30, 0)

    def test_str_uses_describe(self):
        entry = Series("Synthetic Series", 30, 4)
        self.assertEqual(str(entry), entry.describe())


if __name__ == "__main__":
    unittest.main()
