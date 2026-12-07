import type { Concept, DemoStatus, Result, Section } from "./types";

const SECTION_VALUES = ["RWD", "JS", "FEDL", "PY", "RDB", "BEDA"] as const;
const STATUS_VALUES = ["built", "planned", "deferred"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSection(value: unknown): value is Section {
  return SECTION_VALUES.some((section) => section === value);
}

function isDemoStatus(value: unknown): value is DemoStatus {
  return STATUS_VALUES.some((status) => status === value);
}

function isConcept(value: unknown): value is Concept {
  if (!isRecord(value)) {
    return false;
  }
  if (typeof value.id !== "string" || value.id.length === 0) {
    return false;
  }
  if (!isSection(value.section)) {
    return false;
  }
  if (!isRecord(value.concept) || typeof value.concept.en !== "string") {
    return false;
  }
  if (!isRecord(value.demo) || !isDemoStatus(value.demo.status)) {
    return false;
  }
  return true;
}

function isCountRecord<K extends string>(
  value: { [key: string]: number },
): value is Record<K, number> {
  return Object.values(value).every((count) => typeof count === "number");
}

export function filterConcepts(
  concepts: readonly Concept[],
  query: string,
  section: Section | "all",
): Concept[] {
  const needle = query.trim().toLowerCase();
  return concepts.filter((concept) => {
    if (section !== "all" && concept.section !== section) {
      return false;
    }
    if (needle.length === 0) {
      return true;
    }
    return (
      concept.concept.en.toLowerCase().includes(needle) ||
      concept.id.toLowerCase().includes(needle)
    );
  });
}

export function countBy<T, K extends string>(
  items: readonly T[],
  key: (item: T) => K,
): Record<K, number> {
  const counts: { [key: string]: number } = {};
  for (const item of items) {
    const group = key(item);
    const previous = counts[group];
    counts[group] = (previous === undefined ? 0 : previous) + 1;
  }
  if (isCountRecord<K>(counts)) {
    return counts;
  }
  throw new Error("countBy failed to build a numeric record.");
}

export function parseConcepts(raw: unknown): Result<Concept[], string> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Expected an array of concepts." };
  }
  const concepts: Concept[] = [];
  for (let index = 0; index < raw.length; index += 1) {
    const entry = raw[index];
    if (!isConcept(entry)) {
      return {
        ok: false,
        error: `Concept at index ${index} does not match the expected shape.`,
      };
    }
    concepts.push(entry);
  }
  return { ok: true, value: concepts };
}
