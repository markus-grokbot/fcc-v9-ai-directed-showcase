import { StockLedger } from "../legacy";
import { applyMove, type MoveResult } from "../moves";
import type { Material } from "../workshop";

export type Mood = "calm" | "hungry" | "worried";

export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
};

export type SavedMascot = {
  energy: number;
  stock: Record<string, number>;
};

export const STORAGE_KEY = "workshop-mascot";
export const REST_ENERGY = 5;
export const HUNGRY_BELOW = 3;

export type Ticker = (callback: () => void, intervalMs: number) => () => void;

export function defaultTicker(callback: () => void, intervalMs: number): () => void {
  const id = setInterval(callback, intervalMs);
  return () => {
    clearInterval(id);
  };
}

export function attachTicker(callback: () => void, intervalMs: number, ticker: Ticker): () => void {
  return ticker(callback, intervalMs);
}

export function reduceEnergy(energy: number): number {
  return Math.max(0, energy - 1);
}

export function anyOut(ledger: StockLedger, names: readonly string[]): boolean {
  return names.some((name) => ledger.status(name) === "out");
}

export function deriveMood(ledger: StockLedger, names: readonly string[], energy: number): Mood {
  if (anyOut(ledger, names)) {
    return "worried";
  }
  if (energy < HUNGRY_BELOW) {
    return "hungry";
  }
  return "calm";
}

export function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

export function browserStore(candidate?: KeyValueStore): KeyValueStore {
  try {
    // Reading the localStorage global can itself throw in restricted browser contexts.
    const target =
      candidate ?? (typeof localStorage === "undefined" ? undefined : (localStorage as KeyValueStore));
    if (!target) {
      return memoryStore();
    }
    target.setItem("__workshop_probe__", "1");
    target.removeItem?.("__workshop_probe__");
    return target;
  } catch {
    return memoryStore();
  }
}

export function readStock(ledger: StockLedger, materials: readonly { name: string }[]): Record<string, number> {
  const stock: Record<string, number> = {};
  for (const material of materials) {
    stock[material.name] = ledger.quantity(material.name);
  }
  return stock;
}

export function ledgerFromStock(materials: readonly Material[], stock: Record<string, number>): StockLedger {
  return new StockLedger(
    materials.map((material) => ({
      name: material.name,
      quantity: stock[material.name] ?? material.quantity,
    })),
  );
}

function clampEnergy(value: number): number {
  if (!Number.isFinite(value)) {
    return REST_ENERGY;
  }
  return Math.min(REST_ENERGY, Math.max(0, Math.round(value)));
}

export function fallbackMascot(materials: readonly Material[], energy = 4): SavedMascot {
  const stock: Record<string, number> = {};
  for (const material of materials) {
    stock[material.name] = material.quantity;
  }
  return { energy, stock };
}

export function saveMascot(store: KeyValueStore, state: SavedMascot): void {
  store.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadMascot(store: KeyValueStore, fallback: SavedMascot): SavedMascot {
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<SavedMascot>;
    if (typeof parsed.energy !== "number" || !parsed.stock || typeof parsed.stock !== "object") {
      return fallback;
    }
    const stock: Record<string, number> = { ...fallback.stock };
    for (const [name, quantity] of Object.entries(parsed.stock)) {
      if (typeof quantity === "number" && Number.isFinite(quantity) && quantity >= 0) {
        stock[name] = quantity;
      }
    }
    return { energy: clampEnergy(parsed.energy), stock };
  } catch {
    return fallback;
  }
}

export function feed(ledger: StockLedger, material: string): MoveResult {
  return applyMove(ledger, "receive", material, 1);
}
