# Full-stack showcase: freeCodeCamp's study order, built with AI models under my direction

[![Tests](https://github.com/markus-grokbot/fcc-v9-ai-directed-showcase/actions/workflows/pages.yml/badge.svg)](https://github.com/markus-grokbot/fcc-v9-ai-directed-showcase/actions/workflows/pages.yml)

**In 30 seconds.** What it is: small working pieces that show what each freeCodeCamp full-stack section teaches, all set in one invented workshop. How it is organised: one folder per section, in freeCodeCamp's study order; sections 1 to 6 are built, 7 to 14 are coming. How to run it: open `site/index.html` (or serve `site/`), and run `npm test` (Node 24 and Python 3; PostgreSQL is optional).

This repository is a portfolio of what the freeCodeCamp full-stack curriculum teaches, shown as small working pieces. It follows freeCodeCamp's study order, section by section. Every piece is set in one invented makers' workshop (tools, materials, jobs, a crew), so the sections add up to one world instead of unrelated exercises.

I am Markus Isaksson. I directed the work and made the decisions; AI coding models wrote most of the code and reviewed each other's output (see [How it was built](docs/HOW-IT-WAS-BUILT.md)). All data is invented. No real people, companies or accounts appear.

The six current freeCodeCamp certificates are the formal record and can be verified on freeCodeCamp's site (linked from the start page). The pieces here show the same skills in use; sections that are not built yet are marked **Planned** and are plans, not results.

## What is here

| Section | State | What it shows |
| --- | --- | --- |
| 1. Responsive Web Design | Built | Five accessible, responsive pages: job request form, tool cards, stock list, handbook, open-day page |
| 2. JavaScript | Built | Notes converter, bench timer pads, next-tool vote, stock ledger class, forecast lookup (all load the shared workshop data) |
| 3. Front End Development Libraries | Built | A React and TypeScript app that imports the section 2 modules |
| 4. Python | Built | Eight Python pieces with tests; one of them writes the shared data file the other sections use |
| 5. Relational Databases | Built | A PostgreSQL workshop database seeded from that data file, with tested queries, and a progress-tracking database for this project's own development cycle |
| 6. Back-End Development and APIs | Built | A small HTTP API (stock, tool lending with roles and signed tokens, crew profiles, dates, chat handshake) |
| 7 to 14 | Coming | Data Visualization, Quality Assurance, Data Analysis, Information Security, Machine Learning, College Algebra, C#, English (planned, not built) |

A section builds only on earlier ones. The shared style settings are one set of design tokens (`content/design-tokens.json`); change them and every page follows ([docs/STYLES.md](docs/STYLES.md)).

## Look at it

`site/` is plain static HTML, CSS and a little JavaScript. Open `site/index.html` in a browser, or serve the folder with any static server. GitHub Pages publishes the `site/` folder through `.github/workflows/pages.yml` (repository setting: Pages source "GitHub Actions"). Every link is relative, so the site works under any path prefix.

## Progress tracking and focus links

Section 5 also holds a small database that tracks this project's development cycle: freeCodeCamp progress (counts, certificate days and project titles only, from `content/fcc-extract.json`), twelve application slots for December, the requirements an ad names, the showcase items, and the improvements that link a requirement to an item with a status, a day and a commit. The start page shows its figure: each application is worth one twelfth, its share is the closed part of its checklist, and progress is the sum of the shares divided by 12 (the baseline on 2026-12-07 was 0%). Load it with `psql -f workshop.sql -f seed.sql -f progress.sql -f progress_seed.sql` from `sections/05-relational-databases/`.

`project-repos/?focus=typescript` opens the project-repos page filtered to the matching repositories and certificates; the tags are in `content/focus-tags.json`.

## Run the checks

Requirements: Node 24 or newer and Python 3 (standard library only). PostgreSQL is optional: the database tests run when PostgreSQL binaries are installed and skip otherwise. No `npm install` is needed for the main suite.

```
npm test                  # Node tests, Python unittests, SQL tests when PostgreSQL exists
node scripts/build-site.js    # regenerate the start page and section pages
node scripts/build-tokens.js  # regenerate site/styles/tokens.css from the design tokens
```

The React app in `sections/03-front-end-libraries/` has its own `package.json`: `npm ci`, `npm test`, `npm run build` there (the built app is committed in `site/03-front-end-libraries/app/`, so Pages needs no build step).

## Where things are

- `site/` the published pages (start page, one folder per section, shared styles and data)
- `sections/` code and tests per section (Python, SQL, the API, the React app source)
- `extensions/` planned add-ons, described but not built
- `micro-demos/` small stand-alone demos used for comparison
- `content/` the data the pages are generated from (sections, project rows, tokens, texts in English and Swedish)
- `docs/` how to extend it, how it was built, how styles work

## How the content relates to freeCodeCamp

Each piece names the freeCodeCamp project it covers comparable ground to, in its own words and its own workshop setting. Lesson text is not copied. Course submissions are not part of this repository.

## Licence

MIT, see [LICENSE](LICENSE).
