import { useEffect, useMemo, useRef, useState } from "react";
import { workshop, type Material } from "../workshop";
import {
  browserStore,
  defaultTicker,
  deriveMood,
  fallbackMascot,
  feed,
  ledgerFromStock,
  loadMascot,
  readStock,
  reduceEnergy,
  REST_ENERGY,
  saveMascot,
  type KeyValueStore,
  type Ticker,
} from "./mascot";

type MascotProps = {
  store?: KeyValueStore;
  ticker?: Ticker;
  intervalMs?: number;
  materials?: Material[];
};

export function Mascot({
  store,
  ticker = defaultTicker,
  intervalMs = 5000,
  materials = workshop.materials,
}: MascotProps) {
  const bin = useMemo(() => store ?? browserStore(), [store]);
  const opened = useMemo(() => loadMascot(bin, fallbackMascot(materials)), [bin, materials]);
  const ledgerRef = useRef(ledgerFromStock(materials, opened.stock));
  const ledger = ledgerRef.current;
  const [energy, setEnergy] = useState(opened.energy);
  const [revision, setRevision] = useState(0);
  const [choice, setChoice] = useState(materials[0]?.name ?? "");
  const [note, setNote] = useState("");
  const names = materials.map((material) => material.name);
  const mood = deriveMood(ledger, names, energy);

  useEffect(() => {
    return ticker(() => {
      setEnergy((current) => reduceEnergy(current));
    }, intervalMs);
  }, [ticker, intervalMs]);

  useEffect(() => {
    saveMascot(bin, { energy, stock: readStock(ledger, materials) });
  }, [bin, energy, revision, ledger, materials]);

  function onFeed() {
    const result = feed(ledger, choice);
    if (!result.ok) {
      setNote(result.message);
      return;
    }
    setNote(`Received 1 ${choice}.`);
    setRevision((value) => value + 1);
  }

  function onRest() {
    setEnergy(REST_ENERGY);
    setNote("The mascot rests on the bench.");
  }

  return (
    <section className="panel" aria-labelledby="mascot-title">
      <h2 id="mascot-title">Workshop mascot</h2>
      <p className="lede">Mood follows the stock bins and how long the mascot has been awake.</p>
      <p className={`mascot mascot--${mood}`} role="status">
        <span className={`shape shape--${mood}`} aria-hidden="true" />
        <span>
          Mood is {mood}. Energy {energy}.
        </span>
      </p>
      <ul className="stock-list">
        {materials.map((material) => (
          <li key={material.name}>
            {material.name}: {ledger.quantity(material.name)} {material.unit} ({ledger.status(material.name)})
          </li>
        ))}
      </ul>
      <div className="row">
        <label>
          Feed from
          <select value={choice} onChange={(event) => setChoice(event.target.value)}>
            {materials.map((material) => (
              <option key={material.name} value={material.name}>
                {material.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={onFeed}>
          Feed
        </button>
        <button type="button" onClick={onRest}>
          Rest
        </button>
      </div>
      {note ? <p className="meta">{note}</p> : null}
    </section>
  );
}
