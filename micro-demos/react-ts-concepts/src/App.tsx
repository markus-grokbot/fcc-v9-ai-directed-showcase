import { useEffect, useId, useMemo, useState } from "react";
import fixtureJson from "./concepts.fixture.json";
import { filterConcepts, parseConcepts } from "./filter";
import type { Concept, Section } from "./types";

const SECTION_CHOICES = ["all", "RWD", "JS", "FEDL", "PY", "RDB", "BEDA"] as const;

type SectionChoice = Section | "all";

const SECTION_LABELS: Record<SectionChoice, string> = {
  all: "All",
  RWD: "RWD",
  JS: "JS",
  FEDL: "FEDL",
  PY: "PY",
  RDB: "RDB",
  BEDA: "BEDA",
};

function isSectionChoice(value: string): value is SectionChoice {
  return SECTION_CHOICES.some((choice) => choice === value);
}

type SectionFilterProps = {
  name: string;
  value: SectionChoice;
  onChange: (next: SectionChoice) => void;
};

function SectionFilter({ name, value, onChange }: SectionFilterProps) {
  return (
    <fieldset className="section-filter">
      <legend>Section</legend>
      <div className="section-filter__options">
        {SECTION_CHOICES.map((choice) => {
          const id = `${name}-${choice}`;
          return (
            <label key={choice} htmlFor={id} className="section-filter__option">
              <input
                id={id}
                type="radio"
                name={name}
                value={choice}
                checked={value === choice}
                onChange={(event) => {
                  const next = event.target.value;
                  if (isSectionChoice(next)) {
                    onChange(next);
                  }
                }}
              />
              <span>{SECTION_LABELS[choice]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

type ConceptRowProps = {
  concept: Concept;
};

function ConceptRow({ concept }: ConceptRowProps) {
  return (
    <li className="concept-row">
      <div className="concept-row__main">
        <p className="concept-row__text">{concept.concept.en}</p>
        <p className="concept-row__id">{concept.id}</p>
      </div>
      <div className="concept-row__meta">
        <span className="tag">{concept.section}</span>
        <span className={`tag tag--${concept.demo.status}`}>{concept.demo.status}</span>
      </div>
    </li>
  );
}

export function App() {
  const searchId = useId();
  const sectionName = useId();
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<SectionChoice>("all");

  const parsed = useMemo(() => parseConcepts(fixtureJson), []);

  const filtered = useMemo(() => {
    if (!parsed.ok) {
      return [];
    }
    return filterConcepts(parsed.value, query, section);
  }, [parsed, query, section]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `React + TypeScript micro-demo (${filtered.length})`;
    return () => {
      document.title = previousTitle;
    };
  }, [filtered.length]);

  return (
    <main className="page">
      <header className="page__header">
        <p className="eyebrow">freeCodeCamp study notes</p>
        <h1>React + TypeScript micro-demo</h1>
        <p className="lede">
          A study/demonstration artefact. The list is a synthetic fixture of curriculum topics.
          It was coded by an AI model under the owner&apos;s direction and review.
        </p>
      </header>

      {!parsed.ok ? (
        <p className="error" role="alert">
          The fixture could not be read: {parsed.error}
        </p>
      ) : (
        <>
          <form className="controls" role="search" onSubmit={(event) => event.preventDefault()}>
            <div className="field">
              <label htmlFor={searchId}>Search concepts</label>
              <input
                id={searchId}
                type="search"
                value={query}
                placeholder="Type a topic or id"
                autoComplete="off"
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <SectionFilter name={sectionName} value={section} onChange={setSection} />
          </form>

          <p className="count" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "concept" : "concepts"} match.
          </p>

          {filtered.length === 0 ? (
            <p className="empty">No concepts match this filter.</p>
          ) : (
            <ul className="concept-list">
              {filtered.map((concept) => (
                <ConceptRow key={concept.id} concept={concept} />
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
