"""Synthetic media catalogue (concept prototype: py-oop).

Demonstrates: a class hierarchy with an abstract base, per-subclass
polymorphism, and a read-only property that keeps state encapsulated.
No network, no third-party packages, synthetic titles only.
"""

from __future__ import annotations

from abc import ABC, abstractmethod


class Media(ABC):
    """Base type for catalogue entries."""

    def __init__(self, title: str, minutes: int) -> None:
        if not title.strip():
            raise ValueError("title must not be empty")
        if minutes < 0:
            raise ValueError("minutes must not be negative")
        self._title = title.strip()
        self._minutes = minutes

    @property
    def title(self) -> str:
        # Read-only: callers cannot reassign catalogue identity.
        return self._title

    @property
    def minutes(self) -> int:
        return self._minutes

    @abstractmethod
    def describe(self) -> str:
        """One human-readable line for the catalogue listing."""

    def __str__(self) -> str:
        return self.describe()


class Film(Media):
    def __init__(self, title: str, minutes: int, director: str) -> None:
        super().__init__(title, minutes)
        self._director = director

    def describe(self) -> str:
        return f"Film: {self.title} ({self._minutes} min, dir. {self._director})"


class Series(Media):
    def __init__(self, title: str, minutes: int, episodes: int) -> None:
        super().__init__(title, minutes)
        if episodes < 1:
            raise ValueError("a series needs at least one episode")
        self._episodes = episodes

    def describe(self) -> str:
        return f"Series: {self.title} ({self._episodes} episodes)"


def catalogue_lines(entries: list[Media]) -> list[str]:
    """Polymorphic dispatch: each entry formats itself."""
    return [entry.describe() for entry in entries]
