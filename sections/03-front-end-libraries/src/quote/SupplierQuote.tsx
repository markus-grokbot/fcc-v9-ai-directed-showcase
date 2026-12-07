import { useId, useMemo, useState } from "react";
import rates from "../rates.fixture.json";
import { workshop } from "../workshop";
import { quoteFor, type RatesTable } from "./convert";

const table = rates as RatesTable;

export function SupplierQuote() {
  const materialId = useId();
  const quantityId = useId();
  const currencyId = useId();
  const first = workshop.materials[0]?.name ?? "";
  const [material, setMaterial] = useState(first);
  const [quantity, setQuantity] = useState("1");
  const [currency, setCurrency] = useState(table.currencies[0] ?? "mark");

  const quote = useMemo(
    () => quoteFor(quantity, material, currency, table),
    [quantity, material, currency],
  );

  const unit = workshop.materials.find((item) => item.name === material)?.unit ?? "unit";

  return (
    <section className="panel" aria-labelledby="quote-title">
      <h2 id="quote-title">Supplier quote</h2>
      <p className="lede">Price a material in mark, crown, or florin. The rate card is fixed.</p>
      <form className="stack" onSubmit={(event) => event.preventDefault()}>
        <div className="field">
          <label htmlFor={materialId}>Material</label>
          <select id={materialId} value={material} onChange={(event) => setMaterial(event.target.value)}>
            {workshop.materials.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={quantityId}>Quantity ({unit})</label>
          <input
            id={quantityId}
            value={quantity}
            inputMode="decimal"
            autoComplete="off"
            onChange={(event) => setQuantity(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={currencyId}>Currency</label>
          <select id={currencyId} value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {table.currencies.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </form>
      {quote.ok ? (
        <p className="result" aria-live="polite">
          {quantity.trim()} {unit} of {material} comes to {quote.label}.
        </p>
      ) : (
        <p className="error" role="alert">
          {quote.message}
        </p>
      )}
    </section>
  );
}
