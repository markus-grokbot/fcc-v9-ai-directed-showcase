"""Tests for the workshop tower-of-hanoi solver."""

import ast
import unittest

from crate_moves import hanoi_solver


def _frames(n: int) -> list[tuple[list[int], list[int], list[int]]]:
    return [ast.literal_eval(line) for line in hanoi_solver(n).splitlines()]


def _legal(frames: list[tuple[list[int], list[int], list[int]]], n: int) -> None:
    disks = set(range(1, n + 1))
    for pegs in frames:
        seen: list[int] = []
        for peg in pegs:
            for lower, upper in zip(peg, peg[1:]):
                if lower <= upper:
                    raise AssertionError(f"larger disk on a smaller one: {pegs}")
            seen.extend(peg)
        if set(seen) != disks or len(seen) != n:
            raise AssertionError(f"disk set changed: {pegs}")


class CrateMoveTests(unittest.TestCase):
    def test_one_disk(self) -> None:
        self.assertEqual(hanoi_solver(1), "([1], [], [])\n([], [], [1])")

    def test_two_disks_path(self) -> None:
        frames = _frames(2)
        self.assertEqual(len(frames) - 1, 3)
        self.assertEqual(frames[0], ([2, 1], [], []))
        self.assertEqual(frames[-1], ([], [], [2, 1]))
        _legal(frames, 2)

    def test_three_disks(self) -> None:
        frames = _frames(3)
        self.assertEqual(len(frames) - 1, 7)
        self.assertEqual(frames[-1], ([], [], [3, 2, 1]))
        _legal(frames, 3)

    def test_four_disks(self) -> None:
        frames = _frames(4)
        self.assertEqual(len(frames) - 1, 15)
        self.assertEqual(frames[0][0], [4, 3, 2, 1])
        _legal(frames, 4)

    def test_five_disks_move_count(self) -> None:
        frames = _frames(5)
        self.assertEqual(len(frames) - 1, 2 ** 5 - 1)
        self.assertEqual(frames[-1], ([], [], [5, 4, 3, 2, 1]))
        _legal(frames, 5)
        for earlier, later in zip(frames, frames[1:]):
            changed = [index for index in range(3) if earlier[index] != later[index]]
            self.assertEqual(len(changed), 2)

    def test_rejects_bad_height(self) -> None:
        with self.assertRaises(ValueError):
            hanoi_solver(0)
        with self.assertRaises(ValueError):
            hanoi_solver(-3)


if __name__ == "__main__":
    unittest.main()
