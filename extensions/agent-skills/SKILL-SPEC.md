> **Status: plan only (D-40).** Nothing described here is published, and nothing is changed on any marketplace. The usage figure comes from the owner (December 2026).

# Concept Demo Builder — Skill Specification

## 1. Name and one-line purpose
**Concept Demo Builder** — turns a programming concept into a small, tested, documented demo with a little bundled reference code.

## 2. Who it helps and why it is useful without any curriculum connection
Helps any developer or AI-assisted learner who wants a runnable example of a named idea. It is useful on its own for quick proofs of concept, onboarding snippets, reproducing a bug, teaching a teammate, or sanity-checking an approach before writing real code. No curriculum is needed to get value from it.

## 3. When the skill should trigger and when not
Trigger when the user asks to "show how X works", "make a demo of X", "give a minimal runnable example of X", or wants tested reference code for a named concept.

Do not trigger for large app scaffolding, full framework projects, pure explanation with no code wanted, or anything involving private data or credentials.

## 4. Inputs and outputs
The assistant asks for:
- Concept name and a one-sentence goal.
- Language/runtime preference (JavaScript or Python default).
- Constraints: prefer no dependencies, target folder, scope/time budget.
- Optional curriculum tag (concept name and section number).

It produces in one folder:
- Demo source file(s).
- A test file using the bundled runner.
- A short `README.md` with run steps and what it shows.
- A `concept-entry.md` metadata file (see section 6).
- An optional edge-case or accessibility checklist.

## 5. Bundled reference code
Every file stays under 80 lines.
- `runners/test-runner.js` — tiny dependency-free JavaScript test harness (assert, run, report).
- `runners/test-runner.py` — the same harness in Python.
- `templates/concept-entry.md` — template for concept name, section, lesson-topic reference, goal, and file list.
- `examples/01-responsive-layout/` — Section 1 Responsive Web Design: a small accessible responsive layout demo.
- `examples/02-dom-event/` — Section 2 JavaScript: a DOM event handler demo with tests.
- `examples/03-component-state/` — Section 3 Front End Development Libraries: a tiny stateful component example.
- `examples/04-data-transform/` — Section 4 Python: a pure data-transformation function with tests.
- `examples/05-sql-query/` — Section 5 Relational Databases: a small SQL query against a synthetic fixture.
- `examples/06-api-route/` — Section 6 Back-End Development and APIs: a minimal request handler with tests.

## 6. How the bundle links to the curriculum
Each example carries a concept entry stating the concept name, its section number, and a short reference to the lesson topic written in the author's own words. Original lesson text is never copied, and links to anyone's course submission repositories are never included. The link is a lightweight tag for portfolio highlighting, not a dependency.

## 7. Quality gate
A generated demo counts only when it passes all of these:
- Tests run and pass with the bundled runner.
- Accessibility checklist for UI demos, or edge-case checklist for logic (empty, invalid, boundary inputs).
- Synthetic data only.
- No secrets, tokens, or credentials.
- Short README with run steps and purpose.
- Every file under 80 lines.
- No network calls at test time.

## 8. Packaging notes for the marketplace listing (DRAFT)
Title: Concept Demo Builder
Description: Turn any programming concept into a small, tested, documented demo you can run right away. It bundles dependency-free test runners and worked examples so the output is easy to check and reuse.
Tags: demo, testing, examples, reference-code, learning, javascript, python, documentation

## 9. Risks and what not to claim
- Do not claim popularity beyond "around 500 uses across published skills (December 2026)".
- Do not claim skill level, certifications, rankings, or official endorsement.
- Do not promise production-grade code or a security review.
- Risk: examples drift as libraries change — prefer dependency-free code.
- Risk: curriculum tags read as official — state they are the author's own mapping.
- Risk: examples mistaken for full lessons — keep them minimal and clearly scoped.

## 10. Open questions for the owner
1. Which section should the highlighted portfolio example point to first?
2. Which language should be the default when the user does not specify?
3. Should each demo be one flat folder by default, or support multiple files?
