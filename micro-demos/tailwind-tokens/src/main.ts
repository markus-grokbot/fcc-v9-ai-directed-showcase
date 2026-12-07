import "./styles.css";
import concepts from "./concepts.fixture.json";
import tokens from "../design-tokens.json";

type Status = "built" | "planned";

interface Concept {
  id: string;
  section: string;
  concept: { en: string };
  demo: { status: Status };
}

const conceptList = concepts as Concept[];

const swatches: Array<[string, string]> = [
  ["bg", tokens.color.bg],
  ["panel", tokens.color.panel],
  ["line", tokens.color.line],
  ["text", tokens.color.text],
  ["muted", tokens.color.muted],
  ["green", tokens.color.green],
  ["cyan", tokens.color.cyan],
  ["amber", tokens.color.amber],
];

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function statusClasses(status: Status): string {
  return status === "built"
    ? "border-green/40 bg-green/10 text-green"
    : "border-amber/40 bg-amber/10 text-amber";
}

function createHeader(): HTMLElement {
  const header = element("header", "border-b border-line");
  const inner = element("div", "mx-auto w-full max-w-5xl px-4 py-8 sm:px-6");
  const title = element(
    "h1",
    "font-mono text-2xl font-semibold tracking-tight text-green",
    "Tailwind tokens micro-demo",
  );
  const intro = element(
    "p",
    "mt-2 max-w-2xl text-sm leading-relaxed text-muted",
    "A one-page Tailwind CSS v4 demo: the dark developer/terminal design tokens are mapped into the theme with @theme, then used through utility classes, responsive variants and state variants.",
  );
  inner.append(title, intro);
  header.append(inner);
  return header;
}

function createConceptCard(concept: Concept): HTMLLIElement {
  const card = element(
    "li",
    "min-w-0 rounded-md border border-line bg-panel p-4 transition-colors hover:border-green/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan",
  );
  card.tabIndex = 0;

  const top = element("div", "flex flex-wrap items-center justify-between gap-2");
  const badge = element(
    "span",
    "rounded-sm border border-line px-2 py-0.5 font-mono text-xs uppercase tracking-wider text-cyan",
    concept.section,
  );
  const chip = element(
    "span",
    `shrink-0 rounded-sm border px-2 py-0.5 font-mono text-xs ${statusClasses(concept.demo.status)}`,
    concept.demo.status,
  );
  const text = element(
    "p",
    "mt-3 text-sm leading-relaxed text-text break-words",
    concept.concept.en,
  );

  top.append(badge, chip);
  card.append(top, text);
  return card;
}

function createConceptSection(): HTMLElement {
  const section = element("section", "mb-10");
  section.setAttribute("aria-labelledby", "concepts-heading");

  const heading = element("h2", "mb-4 font-mono text-lg text-cyan", "Concept cards");
  heading.id = "concepts-heading";

  const list = element("ul", "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3");
  for (const concept of conceptList) {
    list.append(createConceptCard(concept));
  }

  section.append(heading, list);
  return section;
}

function createTokensSection(): HTMLElement {
  const section = element("section");
  section.setAttribute("aria-labelledby", "tokens-heading");

  const heading = element("h2", "mb-2 font-mono text-lg text-cyan", "Tokens");
  heading.id = "tokens-heading";

  const note = element(
    "p",
    "mb-4 max-w-2xl text-sm leading-relaxed text-muted",
    "Colour tokens from design-tokens.json, mapped into the Tailwind theme with @theme.",
  );

  const list = element("ul", "grid grid-cols-2 gap-3 sm:grid-cols-4");
  for (const [name, hex] of swatches) {
    const item = element(
      "li",
      "flex min-w-0 items-center gap-3 rounded-md border border-line bg-panel p-3",
    );
    const swatch = element("span", "h-8 w-8 shrink-0 rounded-sm border border-line");
    swatch.style.backgroundColor = hex;
    swatch.setAttribute("aria-hidden", "true");

    const meta = element("div", "min-w-0");
    const nameEl = element("div", "font-mono text-xs text-text", name);
    const hexEl = element("div", "break-words font-mono text-xs text-muted", hex);
    meta.append(nameEl, hexEl);

    item.append(swatch, meta);
    list.append(item);
  }

  section.append(heading, note, list);
  return section;
}

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app root");
}

app.className = "min-h-screen bg-bg font-sans text-text antialiased";

const main = element("main", "mx-auto w-full max-w-5xl px-4 py-8 sm:px-6");
main.append(createConceptSection(), createTokensSection());
app.append(createHeader(), main);
