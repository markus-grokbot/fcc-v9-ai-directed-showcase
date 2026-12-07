# Workshop front end

A one-page React and TypeScript bench for the makers' workshop. It is the front-end libraries section of the study portfolio. Styling comes from the shared design tokens. Stock, votes, and card backs come from the section 2 modules and the shared `site/data/workshop.json` list. Section 1 supplies the visual tokens the page is built on.

## Run

From this folder (`sections/03-front-end-libraries`):

- `npm test` runs the Vitest suite.
- `npm run build` typechecks, then writes the production bundle to `site/03-front-end-libraries/app`.
- `npm run dev` starts the Vite dev server.

No extra installs. Dependencies already live in `node_modules`.

## Panels

Each panel mirrors one freeCodeCamp Front End Development Libraries project, in workshop wording.

- Supplier quote mirrors the currency converter.
- Peg board mirrors tic-tac-toe.
- Work gallery mirrors the photography exhibit.
- Safety cards mirrors the flashcard quiz.
- Mascot mirrors the digital pet.
- Shop floor is the section 2 combination: the stock ledger and the tool poll on the same bench.
