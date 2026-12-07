"""Showcase piece for the freeCodeCamp project "Implement the Tower of Hanoi Algorithm" (workshop version).
Moves a stack of crates with a recursive helper and a one-crate base case.
Each step is one legal transfer, so the run takes 2^n - 1 moves.
The result lists the three rods at the start and after every move.
"""

from __future__ import annotations


def hanoi_solver(n: int) -> str:
    if not isinstance(n, int) or isinstance(n, bool) or n < 1:
        raise ValueError("n must be a positive integer")
    pegs: list[list[int]] = [list(range(n, 0, -1)), [], []]
    frames = [repr((list(pegs[0]), list(pegs[1]), list(pegs[2])))]

    def shift(count: int, src: int, dst: int, spare: int) -> None:
        if count == 0:
            return
        shift(count - 1, src, spare, dst)
        disk = pegs[src].pop()
        pegs[dst].append(disk)
        frames.append(repr((list(pegs[0]), list(pegs[1]), list(pegs[2]))))
        shift(count - 1, spare, dst, src)

    shift(n, 0, 2, 1)
    return "\n".join(frames)
