# Python workshop pieces

Eight small standard-library Python modules, each a workshop-themed version of a freeCodeCamp Python certification project (the mapping lives in `content/cert-projects.json`). All data is synthetic and shared through `workshop_data.py`.

| Module | freeCodeCamp project | Ground covered |
| --- | --- | --- |
| `settings_manager.py` | User Configuration Manager | dictionary add/update/delete/view, status strings |
| `budget.py` | Budget App | ledger class, balance checks, formatted output, bar chart |
| `board_shapes.py` | Polygon Area Calculator | inheritance, computed methods, validated sizes |
| `tool_index.py` | Hash Table | own hash function, collisions, missing keys |
| `crate_moves.py` | Tower of Hanoi | recursion, move generation, state snapshots |
| `quote_lines.py` | Arithmetic Formatter (earlier certificate) | aligned columns, input validation |
| `job_time.py` | Time Calculator (earlier certificate) | clock arithmetic, day roll-over |
| `token_draw.py` | Probability Calculator (earlier certificate) | sampling without replacement, repeated experiments |

Run the tests: `cd sections/04-python && python3 -B -m unittest -q` (70 tests). The root `npm test` runs them too.

Written by AI coding models under the owner's direction (Grok Build wrote the first five, OpenCode the last three); each side was reviewed by another tool. See `REVIEWS.md`.
