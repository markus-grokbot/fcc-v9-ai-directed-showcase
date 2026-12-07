"""Shared synthetic data for the workshop showcase pieces (invented; no real people or businesses)."""

CATEGORIES = ("materials", "tools", "rent")
TOOL_TAGS = ["saw", "sander", "drill", "plane", "chisel", "clamp", "vise", "lathe"]
DEFAULT_SETTINGS = {"units": "cm", "currency": "sek", "opening": "09:00", "language": "en"}
BOARDS = [(120, 30), (60, 30), (30, 30)]          # (width, height) in cm
QUOTE_LINES = ["32 + 698", "3801 - 2", "45 + 43", "123 + 49"]
JOBS = [("shelf", "10:15 AM", 150), ("stool", "11:40 PM", 95), ("frame", "02:30 PM", 725)]  # (name, start, minutes)
HAT_CONTENTS = {"saw": 2, "drill": 3, "clamp": 4}  # token -> count

# Shared with the section 1 pages (stock list and tool cards) and the section 2 pieces (D-38): one source of truth.
LOW_AT = 3  # a material with this many units or fewer is "low"; zero is "out"
MATERIALS = [  # (name, unit, quantity)
    ("Pine board", "metre", 24), ("Birch ply", "sheet", 6), ("Oak strip", "metre", 3), ("Brass screw", "box", 2),
    ("Hide glue", "tin", 0), ("Linseed oil", "litre", 8), ("Sandpaper", "pack", 1), ("Beeswax", "block", 0),
]
TOOLS = [  # (name, one-line use, card rank)
    ("Saw", "Cuts stock to length.", "A"), ("Sander", "Smooths a face before finish.", "K"),
    ("Drill", "Bores holes for fixings.", "Q"), ("Plane", "Trues an edge in long strokes.", "J"),
    ("Chisel", "Pares waste from a joint.", "10"), ("Clamp", "Holds parts while glue sets.", "9"),
    ("Vise", "Grips work at the bench.", "8"), ("Lathe", "Turns round parts between centres.", "7"),
]
