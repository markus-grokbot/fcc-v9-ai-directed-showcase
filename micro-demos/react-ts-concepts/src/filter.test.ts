import { describe, expect, it } from "vitest";
import fixture from "./concepts.fixture.json";
import { countBy, filterConcepts, parseConcepts } from "./filter";
import type { Concept } from "./types";

function loadFixture(): Concept[] {
  const parsed = parseConcepts(fixture);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }
  return parsed.value;
}

describe("parseConcepts", () => {
  it("accepts the synthetic fixture", () => {
    const result = parseConcepts(fixture);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toHaveLength(35);
      expect(result.value[0]?.id).toBe("rwd-semantic-a11y");
    }
  });

  it("accepts a deferred status", () => {
    const result = parseConcepts([
      {
        id: "sample-deferred",
        section: "JS",
        concept: { en: "A deferred sample" },
        demo: { status: "deferred" },
      },
    ]);
    expect(result).toEqual({
      ok: true,
      value: [
        {
          id: "sample-deferred",
          section: "JS",
          concept: { en: "A deferred sample" },
          demo: { status: "deferred" },
        },
      ],
    });
  });

  it("rejects input that is not an array", () => {
    expect(parseConcepts({ id: "nope" })).toEqual({
      ok: false,
      error: "Expected an array of concepts.",
    });
  });

  it("rejects a concept with a bad shape", () => {
    const result = parseConcepts([
      {
        id: "bad-section",
        section: "NOPE",
        concept: { en: "Unknown section" },
        demo: { status: "built" },
      },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("index 0");
    }
  });
});

describe("filterConcepts", () => {
  const concepts = loadFixture();

  it("returns every concept for an empty query and all sections", () => {
    expect(filterConcepts(concepts, "  ", "all")).toHaveLength(concepts.length);
  });

  it("filters by section", () => {
    const python = filterConcepts(concepts, "", "PY");
    expect(python).toHaveLength(3);
    expect(python.every((concept) => concept.section === "PY")).toBe(true);
  });

  it("matches concept text without case sensitivity", () => {
    const matches = filterConcepts(concepts, "TYPESCRIPT", "all");
    expect(matches.map((concept) => concept.id)).toEqual(["fedl-typescript"]);
  });

  it("matches the id and combines the section filter", () => {
    const matches = filterConcepts(concepts, "js-json", "JS");
    expect(matches).toHaveLength(1);
    expect(matches[0]?.id).toBe("js-json");
    expect(filterConcepts(concepts, "js-json", "PY")).toHaveLength(0);
  });
});

describe("countBy", () => {
  it("counts items by a chosen key", () => {
    const concepts = loadFixture();
    const counts = countBy(concepts, (concept) => concept.section);
    expect(counts.RWD).toBe(5);
    expect(counts.JS).toBe(8);
    expect(counts.FEDL).toBe(3);
    expect(counts.PY).toBe(3);
    expect(counts.RDB).toBe(5);
    expect(counts.BEDA).toBe(11);
  });

  it("returns an empty record for an empty list", () => {
    expect(countBy([], (item: { kind: "only" }) => item.kind)).toEqual({});
  });
});
