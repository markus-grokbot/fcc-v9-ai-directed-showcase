import type { StockLedger } from "./legacy";

export type MoveResult = { ok: true } | { ok: false; message: string };

export function applyMove(
  ledger: StockLedger,
  action: "receive" | "issue",
  item: string,
  qty: number,
): MoveResult {
  try {
    if (action === "receive") {
      ledger.receive(item, qty);
    } else {
      ledger.issue(item, qty);
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stock move failed.";
    return { ok: false, message };
  }
}
