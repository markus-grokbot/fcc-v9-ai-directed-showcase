import type { Workshop } from "../workshop";

export type ExhibitTag = "job" | "tool";

export type Exhibit = {
  title: string;
  caption: string;
  tag: ExhibitTag;
};

export function exhibitsFrom(source: Pick<Workshop, "jobs" | "tools">): Exhibit[] {
  const jobs = source.jobs.map((job) => ({
    title: job.name,
    caption: `${job.minutes} minutes, ${job.start} to ${job.end}.`,
    tag: "job" as const,
  }));
  const tools = source.tools.map((tool) => ({
    title: tool.name,
    caption: tool.use,
    tag: "tool" as const,
  }));
  return [...jobs, ...tools];
}

export function filterByTag(items: readonly Exhibit[], tag: "all" | ExhibitTag): Exhibit[] {
  if (tag === "all") {
    return [...items];
  }
  return items.filter((item) => item.tag === tag);
}
