# Sections (code)

`sections/NN-slug/` holds the non-web code and tests of each numbered section; the pages live in `site/NN-slug/`. The master list and order are in `content/sections.json` (fCC order, see `sources/fcc/study-order.json`).

| Folder | Content |
| --- | --- |
| `03-front-end-libraries/` | React 19 + TypeScript app (five project panels and a shop floor), vitest tests; the build is committed to `site/03-front-end-libraries/app/` |
| `04-python/` | Eight Python pieces with tests, plus `stock_export.py`, which writes the shared `site/data/workshop.json` |
| `05-relational-databases/` | PostgreSQL schema, a seed generated from the shared data file, and five query files with tests |
| `06-back-end-apis/` | A small HTTP API (stock, tool lending with roles and signed tokens, profiles, dates, chat handshake) and its generated reference page |

Sections 1 and 2 have no folder here: their code is the pages themselves (`site/01-responsive-web-design/`, `site/02-javascript/`). Other sections add their folder when they get code.
