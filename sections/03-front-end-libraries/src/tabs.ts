export const PANELS = [
  { id: "quote", label: "Supplier quote" },
  { id: "pegs", label: "Peg board" },
  { id: "gallery", label: "Work gallery" },
  { id: "cards", label: "Safety cards" },
  { id: "mascot", label: "Mascot" },
  { id: "floor", label: "Shop floor" },
] as const;

export type PanelId = (typeof PANELS)[number]["id"];

const TAB_KEYS = new Set(["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"]);

/** Next tab index for a tablist key, or null when the key is not a tab key. */
export function nextTab(index: number, key: string, count: number): number | null {
  if (!TAB_KEYS.has(key) || count <= 0) {
    return null;
  }
  if (key === "Home") {
    return 0;
  }
  if (key === "End") {
    return count - 1;
  }
  if (key === "ArrowRight" || key === "ArrowDown") {
    return (index + 1) % count;
  }
  return (index - 1 + count) % count;
}
