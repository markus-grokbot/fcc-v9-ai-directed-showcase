"""Showcase piece for the freeCodeCamp project "Build a Polygon Area Calculator" (workshop version).
Rectangle and Square share area, perimeter, diagonal, and a star picture.
Square overrides the width and height setters so both sides stay equal.
A helper prices a shape from its area, and one shape can count how many of another fit inside.
"""

from __future__ import annotations


def _size(value: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise ValueError("dimensions must be positive whole numbers")
    return value


class Rectangle:
    def __init__(self, width: int, height: int) -> None:
        self.width = _size(width)
        self.height = _size(height)

    def set_width(self, width: int) -> None:
        self.width = _size(width)

    def set_height(self, height: int) -> None:
        self.height = _size(height)

    def get_area(self) -> int:
        return self.width * self.height

    def get_perimeter(self) -> int:
        return 2 * (self.width + self.height)

    def get_diagonal(self) -> float:
        return (self.width ** 2 + self.height ** 2) ** 0.5

    def get_picture(self) -> str:
        if self.width > 50 or self.height > 50:
            return "This shape is too big to draw."
        return ("*" * self.width + "\n") * self.height

    def get_amount_inside(self, other: Rectangle) -> int:
        return (self.width // other.width) * (self.height // other.height)

    def __repr__(self) -> str:
        return f"Rectangle(width={self.width}, height={self.height})"


class Square(Rectangle):
    def __init__(self, side: int) -> None:
        super().__init__(side, side)

    def set_side(self, side: int) -> None:
        self.width = self.height = _size(side)

    def set_width(self, width: int) -> None:
        self.set_side(width)

    def set_height(self, height: int) -> None:
        self.set_side(height)

    def __repr__(self) -> str:
        return f"Square(side={self.width})"


def material_cost(shape: Rectangle, price_per_square_unit: float) -> float:
    return shape.get_area() * price_per_square_unit
