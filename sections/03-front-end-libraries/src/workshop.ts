import workshopJson from "../../../site/data/workshop.json";

export type Material = {
  name: string;
  unit: string;
  quantity: number;
  status: "out" | "low" | "in stock";
};

export type Tool = {
  name: string;
  use: string;
  rank: string;
};

export type Job = {
  name: string;
  start: string;
  minutes: number;
  end: string;
};

export type Workshop = {
  materials: Material[];
  tools: Tool[];
  jobs: Job[];
};

export const workshop = workshopJson as Workshop;
