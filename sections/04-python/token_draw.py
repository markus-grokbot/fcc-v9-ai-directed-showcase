"""Showcase piece for the freeCodeCamp project "Build a Probability Calculator Project" (workshop version).

Covers a token-holding class, drawing tokens without replacement, and
estimating probabilities with a supplied random generator.
"""

from __future__ import annotations

import random
from collections import Counter


class Hat:
    """Hold a bag of tokens described by token name and count."""

    def __init__(self, **tokens: int) -> None:
        self.contents: list[str] = []
        self._default_rng = random.Random(7)  # repeatable when no generator is passed
        for name, count in tokens.items():
            if count < 0:
                raise ValueError(f"count for {name!r} must not be negative")
            self.contents.extend([name] * count)

    def draw(self, n: int, rng: random.Random | None = None) -> list[str]:
        """Remove and return ``n`` random tokens (all of them if ``n`` is too large)."""
        if n < 0:
            raise ValueError("cannot draw a negative number of tokens")
        chooser = rng if rng is not None else self._default_rng
        if n >= len(self.contents):
            drawn = list(self.contents)
            self.contents.clear()
            return drawn
        drawn: list[str] = []
        for _ in range(n):
            drawn.append(self.contents.pop(chooser.randrange(len(self.contents))))
        return drawn


def experiment(
    hat: Hat,
    expected: dict[str, int],
    num_drawn: int,
    num_experiments: int,
    rng: random.Random,
) -> float:
    """Estimate the chance of drawing at least the expected token counts."""
    if num_experiments <= 0:
        raise ValueError("num_experiments must be positive")
    counts = Counter(hat.contents)
    successes = 0
    for _ in range(num_experiments):
        fresh = Hat(**counts)
        drawn = Counter(fresh.draw(num_drawn, rng=rng))
        if all(drawn[name] >= need for name, need in expected.items()):
            successes += 1
    return successes / num_experiments
