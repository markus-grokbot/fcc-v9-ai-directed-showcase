export type Section = "RWD" | "JS" | "FEDL" | "PY" | "RDB" | "BEDA";

export type DemoStatus = "built" | "planned" | "deferred";

export interface Concept {
  id: string;
  section: Section;
  concept: { en: string };
  demo: { status: DemoStatus };
}

export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };
