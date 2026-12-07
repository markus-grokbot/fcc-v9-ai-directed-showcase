"""Tests for workshop board shapes."""

import unittest

from workshop_data import BOARDS
from board_shapes import Rectangle, Square, material_cost


class BoardShapeTests(unittest.TestCase):
    def test_rectangle_measures_from_boards(self) -> None:
        wide = Rectangle(*BOARDS[0])
        self.assertEqual(wide.get_area(), 120 * 30)
        self.assertEqual(wide.get_perimeter(), 2 * (120 + 30))
        self.assertAlmostEqual(wide.get_diagonal(), (120 ** 2 + 30 ** 2) ** 0.5)

    def test_rectangle_setters_are_independent(self) -> None:
        board = Rectangle(*BOARDS[1])
        board.set_width(40)
        self.assertEqual(board.height, 30)
        board.set_height(10)
        self.assertEqual((board.width, board.height), (40, 10))
        self.assertEqual(repr(board), "Rectangle(width=40, height=10)")

    def test_picture_and_too_big(self) -> None:
        small = Rectangle(2, 3)
        self.assertEqual(small.get_picture(), "**\n**\n**\n")
        huge = Rectangle(*BOARDS[0])
        self.assertEqual(huge.get_picture(), "This shape is too big to draw.")
        edge = Rectangle(50, 1)
        self.assertEqual(edge.get_picture(), "*" * 50 + "\n")

    def test_amount_inside(self) -> None:
        bench = Rectangle(*BOARDS[1])
        tile = Square(BOARDS[2][0])
        self.assertEqual(bench.get_amount_inside(tile), 2)
        self.assertEqual(tile.get_amount_inside(bench), 0)

    def test_square_overrides_setters(self) -> None:
        tile = Square(BOARDS[2][0])
        self.assertIsInstance(tile, Rectangle)
        tile.set_width(12)
        self.assertEqual((tile.width, tile.height), (12, 12))
        tile.set_height(8)
        self.assertEqual((tile.width, tile.height), (8, 8))
        tile.set_side(4)
        self.assertEqual(repr(tile), "Square(side=4)")

    def test_square_diagonal_and_picture(self) -> None:
        tile = Square(3)
        self.assertEqual(tile.get_area(), 9)
        self.assertAlmostEqual(tile.get_diagonal(), (18) ** 0.5)
        self.assertEqual(tile.get_picture(), "***\n***\n***\n")

    def test_material_cost_uses_area(self) -> None:
        panel = Rectangle(*BOARDS[0])
        self.assertEqual(material_cost(panel, 2), 7200)
        self.assertEqual(material_cost(Square(BOARDS[2][0]), 1.5), 30 * 30 * 1.5)

    def test_three_four_five_diagonal(self) -> None:
        self.assertEqual(Rectangle(3, 4).get_diagonal(), 5.0)


    def test_non_positive_or_odd_sizes_are_rejected(self):
        for bad in (0, -3, 2.5, True):
            with self.assertRaises(ValueError):
                Rectangle(bad, 4)
            with self.assertRaises(ValueError):
                Square(bad)
        rect = Rectangle(2, 3)
        with self.assertRaises(ValueError):
            rect.set_height(0)
        self.assertEqual(rect.get_area(), 6)


if __name__ == "__main__":
    unittest.main()
