/** Manage stock quantities and a private receipt/issue history. */
export class StockLedger {
  #stock = new Map(); #history = []
  constructor(items = []) { for (const item of items) this.#stock.set(item.name, item.quantity) }
  /** Add a positive quantity to an item. */
  receive(item, qty) { this.#validate(qty); this.#stock.set(item, this.quantity(item) + qty); this.#history.push({ item, qty, action: 'receive' }) }
  /** Remove a positive quantity unless it would overdraw stock. */
  issue(item, qty) { this.#validate(qty); if (qty > this.quantity(item)) throw new RangeError('Insufficient stock'); this.#stock.set(item, this.quantity(item) - qty); this.#history.push({ item, qty, action: 'issue' }) }
  /** Read an item's current quantity, with unknown items at zero. */
  quantity(item) { return this.#stock.get(item) || 0 }
  /** Classify stock as out, low, or in stock. */
  status(item) { const qty = this.quantity(item); return qty === 0 ? 'out' : qty <= 3 ? 'low' : 'in stock' }
  /** Return a copy of the transaction history. */
  get history() { return this.#history.map((entry) => ({ ...entry })) }
  #validate(qty) { if (!Number.isInteger(qty) || qty <= 0) throw new RangeError('Quantity must be a positive whole number') }
}
