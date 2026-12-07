# Extending the showcase

The showcase is data-driven so pieces can be added without touching the generator (D-34, D-36).

## Add a piece to an existing section
1. Put code in `sections/NN-slug/` (with its tests) or a page in `site/NN-slug/<piece>/`.
2. Add or update the project row in `content/cert-projects.json`: `showcase.title`, `showcase.status` (`planned` or `built`), `showcase.path` (code) or `showcase.page` (web page).
3. `combinesWith` of a section (in `content/sections.json`) may list earlier sections only.
4. Run `npm run build:site` and `npm test`.

## Add an add-on (for example an MCP piece)
1. Add an entry to `extensions` in `content/sections.json`: `id`, `title`, `attachesTo` (section codes), `status` (`slot`, `planned` or `built`), `note`.
2. Create `extensions/<id>/` with a README and the code or notes. Tests for it live beside the code.
3. When the entry becomes `built`, give it a `path` that exists; the test suite checks that.
4. Public text follows the same rules as everything else: synthetic data, no names of employers, no unverified claims.

## Add a section
Sections 1 to 14 follow freeCodeCamp's order (`sources/fcc/study-order.json`). A new section is added at the end with the next number and `kind: "legacy"` or `"extension"`; do not renumber existing ones.

## Swap the style
`content/design-tokens.json` → `npm run build:tokens` → `site/styles/tokens.css`. Section CSS uses tokens only, so nothing else changes. Alternative looks live in `site/micro/`.
