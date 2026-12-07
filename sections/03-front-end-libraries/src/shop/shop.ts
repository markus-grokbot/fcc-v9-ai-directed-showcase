import { Poll, type StockLedger } from "../legacy";
import type { Material, Tool } from "../workshop";

export type FloorRow = Material & { quantity: number; status: Material["status"] };

export function floorRows(ledger: StockLedger, materials: readonly Material[]): FloorRow[] {
  return materials.map((material) => ({
    ...material,
    quantity: ledger.quantity(material.name),
    status: ledger.status(material.name),
  }));
}

export function statusesMatch(ledger: StockLedger, materials: readonly Material[]): boolean {
  return materials.every((material) => ledger.status(material.name) === material.status);
}

export type VoteResult = { ok: true } | { ok: false; message: string };

export function castToolVote(poll: Poll, voter: string, option: string): VoteResult {
  const name = voter.trim();
  if (!name) {
    return { ok: false, message: "Enter a bench tag before voting." };
  }
  try {
    poll.cast(name, option);
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Vote failed.";
    return { ok: false, message };
  }
}

export function toolPoll(tools: readonly Tool[]): Poll {
  return new Poll(tools.map((tool) => tool.name));
}
