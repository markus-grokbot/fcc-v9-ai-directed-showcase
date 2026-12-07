# Styles stay swappable

Every page links `site/styles/tokens.css` and styles itself with `var(--color-*)`, `var(--font-*)`, `var(--space-*)`, `var(--type-*)` and `var(--radius-*)` only. A test rejects colour literals in section CSS.

- The current values come from `content/design-tokens.json` (style "B", a dark developer look). They are a starting point, not a decision.
- To try another look: edit the JSON (or replace `site/styles/tokens.css` for a quick experiment), run `node scripts/build-tokens.js`, reload.
- `site/micro/` holds small pages that show other styles side by side.
- Text and background pairs are checked against WCAG AA contrast in `test/design-tokens.test.js`.

- Certificate figures on the start page use `--color-cert-*` tokens (paper, ink, banner, frame, pattern, ribbon). Edit those entries in `content/design-tokens.json` and run `node scripts/build-tokens.js` to restyle the certificates with the rest of the site.
