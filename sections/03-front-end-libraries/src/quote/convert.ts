export type RatesTable = {
  base: string;
  currencies: string[];
  prices: Record<string, number>;
  rates: Record<string, number>;
};

export type Quote =
  | { ok: true; total: number; label: string }
  | { ok: false; message: string };

export function parseQuantity(raw: string): { ok: true; value: number } | { ok: false; message: string } {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { ok: false, message: "Enter a quantity." };
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return { ok: false, message: "Quantity must be a number." };
  }
  if (value < 0) {
    return { ok: false, message: "Quantity cannot be negative." };
  }
  return { ok: true, value };
}

/** Convert a mark unit price into the chosen currency and round to cents. */
export function convert(quantity: number, unitPriceMarks: number, rate: number): number {
  return Math.round(quantity * unitPriceMarks * rate * 100) / 100;
}

export function formatTotal(amount: number, currency: string): string {
  return `${amount.toFixed(2)} ${currency}`;
}

export function quoteFor(
  quantityRaw: string,
  material: string,
  currency: string,
  table: RatesTable,
): Quote {
  const parsed = parseQuantity(quantityRaw);
  if (!parsed.ok) {
    return parsed;
  }
  const unitPrice = table.prices[material];
  if (unitPrice === undefined) {
    return { ok: false, message: "No price is listed for that material." };
  }
  const rate = table.rates[currency];
  if (rate === undefined) {
    return { ok: false, message: "That currency is not on the board." };
  }
  const total = convert(parsed.value, unitPrice, rate);
  if (!Number.isFinite(total)) {
    return { ok: false, message: "The quote could not be figured." };
  }
  return { ok: true, total, label: formatTotal(total, currency) };
}
