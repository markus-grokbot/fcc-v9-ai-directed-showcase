# Section 5: Relational databases

This section is the makers' workshop in PostgreSQL. It follows the same shop as the rest of the portfolio: eight materials, eight tools, and three jobs.

## How it combines with sections 2 and 4

Section 4 writes `site/data/workshop.json`. `make_seed.py` reads that file (path `../../site/data/workshop.json` from this directory) and writes `seed.sql`. Section 2 shows the same shop, so names and quantities stay aligned: the database does not invent a second list of materials, tools, or jobs.

Crew roles, benches, job-material links, and bookings are small constants in `make_seed.py`, documented at the top of that script. Stool is booked nowhere in the material list on purpose, so a left join can find a job with no materials. Pine board is linked to shelf and frame, so a `HAVING` query can find a shared material.

## Load

From this directory, with a database that can create functions:

```
psql -f workshop.sql -f seed.sql
```

Then run the topic files the same way: `catalogue.sql`, `job_log.sql`, `bookings.sql`, `cleanup.sql`, and `scoring_game.sql`.

Rebuild the seed after the JSON changes:

```
python3 make_seed.py
python3 make_seed.py --check
```

`--check` exits 1 when `seed.sql` would change. `--input` and `--output` point the script at another JSON file and another SQL file.

## Files

| File | freeCodeCamp project it mirrors | What it shows |
| --- | --- | --- |
| `workshop.sql` | Celestial Bodies | Tables, primary keys, foreign keys, and named checks |
| `seed.sql` | World Cup (the load step) | `INSERT` rows only, generated from the shared JSON |
| `make_seed.py` | World Cup (the load step) | Deterministic seed writer and quote escaping |
| `catalogue.sql` | Celestial Bodies | Columns, row counts, and foreign keys from `information_schema` |
| `job_log.sql` | World Cup | Joins, `GROUP BY`, a left join for unused jobs, and `HAVING` |
| `bookings.sql` | Salon Appointment Scheduler | Conflict check and free slots (`generate_series`, `NOT EXISTS`) |
| `cleanup.sql` | Periodic Table | Messy units fixed with `UPDATE`, `CASE`, `trim`, and `lower` in one transaction |
| `scoring_game.sql` | Number Guessing Game | `play_guess(game_id, guess)` and the `best_scores` view |

`queries-style.reference.sql` is only a style sample for named queries. It is not loaded.

## Shop rules encoded in the schema

- Material quantity is at least 0. Job length and material units on a job are greater than 0.
- A booking occupies one bench, one day, and one slot from 1 to 8.
- `play_guess` answers `higher`, `lower`, or `correct`, stores the guess, and rejects numbers outside 1..100.
- `best_scores` lists games that have a correct guess and the number of guesses stored for that game.
