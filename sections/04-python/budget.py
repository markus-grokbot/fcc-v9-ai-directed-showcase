"""Showcase piece for the freeCodeCamp project "Build a Budget App" (workshop version).
Tracks deposits, withdrawals, and transfers on a category ledger.
The string form is a starred title, aligned rows, and a total.
A bar chart shows each category's share of all withdrawals.
"""

from __future__ import annotations


def _positive(amount: float) -> float:
    if amount <= 0:
        raise ValueError("amount must be greater than zero")
    return amount


class Category:
    def __init__(self, name: str) -> None:
        self.name = name
        self.ledger: list[dict[str, float | str]] = []

    def deposit(self, amount: float, description: str = "") -> None:
        _positive(amount)
        self.ledger.append({"amount": amount, "description": description})

    def withdraw(self, amount: float, description: str = "") -> bool:
        _positive(amount)
        if not self.check_funds(amount):
            return False
        self.ledger.append({"amount": -amount, "description": description})
        return True

    def get_balance(self) -> float:
        return sum(float(row["amount"]) for row in self.ledger)

    def transfer(self, amount: float, other: Category) -> bool:
        _positive(amount)
        if not self.check_funds(amount):
            return False
        self.withdraw(amount, f"moved to {other.name}")
        other.deposit(amount, f"moved from {self.name}")
        return True

    def check_funds(self, amount: float) -> bool:
        return amount <= self.get_balance()

    def __str__(self) -> str:
        lines = [self.name.center(30, "*")]
        for row in self.ledger:
            desc = str(row["description"])[:23]
            amount = f"{float(row['amount']):.2f}"
            lines.append(f"{desc:<23}{amount:>7}")
        lines.append(f"Total: {self.get_balance():.2f}")
        return "\n".join(lines)


def spend_chart(categories: list[Category]) -> str:
    withdrawn: list[float] = []
    for category in categories:
        taken = 0.0
        for row in category.ledger:
            value = float(row["amount"])
            if value < 0:
                taken += -value
        withdrawn.append(taken)
    whole = sum(withdrawn)
    shares = [int((taken / whole) * 10) * 10 if whole else 0 for taken in withdrawn]
    chart = ["Share of withdrawals"]
    for mark in range(100, -1, -10):
        cells = "".join("o  " if share >= mark else "   " for share in shares)
        chart.append(f"{mark:>3}| {cells}")
    chart.append("    " + "-" * (len(categories) * 3 + 1))
    height = max((len(category.name) for category in categories), default=0)
    for index in range(height):
        letters = "".join(
            (category.name[index] + "  ") if index < len(category.name) else "   "
            for category in categories
        )
        chart.append(f"     {letters}")
    return "\n".join(chart)
