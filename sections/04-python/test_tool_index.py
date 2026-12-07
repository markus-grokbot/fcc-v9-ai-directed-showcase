"""Tests for the workshop tool-tag hash table."""

import unittest

from workshop_data import TOOL_TAGS
from tool_index import HashTable


class ToolIndexTests(unittest.TestCase):
    def test_add_and_lookup(self) -> None:
        table = HashTable()
        table.add("drill", 3)
        self.assertEqual(table.lookup("drill"), 3)

    def test_overwrite_same_key(self) -> None:
        table = HashTable()
        table.add("lathe", "bay-a")
        table.add("lathe", "bay-b")
        self.assertEqual(table.lookup("lathe"), "bay-b")
        self.assertEqual(len(table.collection[table.hash_key("lathe")]), 1)

    def test_missing_lookup_and_remove(self) -> None:
        table = HashTable()
        table.add("vise", 1)
        self.assertIsNone(table.lookup("plane"))
        table.remove("plane")
        self.assertEqual(table.lookup("vise"), 1)

    def test_remove_drops_empty_bucket(self) -> None:
        table = HashTable()
        table.add("clamp", 4)
        digest = table.hash_key("clamp")
        table.remove("clamp")
        self.assertIsNone(table.lookup("clamp"))
        self.assertNotIn(digest, table.collection)

    def test_anagram_collision_coexists(self) -> None:
        table = HashTable()
        self.assertEqual(table.hash_key("saw"), table.hash_key("was"))
        self.assertNotEqual("saw", "was")
        table.add("saw", "rip")
        table.add("was", "past")
        digest = table.hash_key("saw")
        self.assertEqual(set(table.collection[digest]), {"saw", "was"})
        self.assertEqual(table.lookup("saw"), "rip")
        self.assertEqual(table.lookup("was"), "past")
        table.remove("saw")
        self.assertIsNone(table.lookup("saw"))
        self.assertEqual(table.lookup("was"), "past")

    def test_index_tool_tags(self) -> None:
        table = HashTable()
        for tag in TOOL_TAGS:
            table.add(tag, tag.upper())
        self.assertEqual([table.lookup(tag) for tag in TOOL_TAGS], [tag.upper() for tag in TOOL_TAGS])
        self.assertIn("saw", TOOL_TAGS)

    def test_hash_is_code_point_sum(self) -> None:
        table = HashTable()
        self.assertEqual(table.hash_key("saw"), ord("s") + ord("a") + ord("w"))
        self.assertNotEqual(table.hash_key("drill"), table.hash_key("plane"))


if __name__ == "__main__":
    unittest.main()
