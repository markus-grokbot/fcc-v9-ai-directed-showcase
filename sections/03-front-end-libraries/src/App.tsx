import { useState, type KeyboardEvent } from "react";
import { SafetyCards } from "./cards/SafetyCards";
import { WorkGallery } from "./gallery/WorkGallery";
import { Mascot } from "./mascot/Mascot";
import { PegBoard } from "./pegs/PegBoard";
import { SupplierQuote } from "./quote/SupplierQuote";
import { ShopFloor } from "./shop/ShopFloor";
import { nextTab, PANELS } from "./tabs";

export function App() {
  const [index, setIndex] = useState(0);
  const current = PANELS[index] ?? PANELS[0];

  function onTabsKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const next = nextTab(index, event.key, PANELS.length);
    if (next === null) {
      return;
    }
    event.preventDefault();
    setIndex(next);
    const target = PANELS[next];
    if (target) {
      document.getElementById(`tab-${target.id}`)?.focus();
    }
  }

  return (
    <main className="page">
      <header className="page__header">
        <p className="eyebrow">Front end libraries</p>
        <h1>Workshop front end</h1>
        <p className="lede">
          Five bench projects and a shop floor that reads the shared workshop list through the
          section 2 ledger, poll, and notes.
        </p>
      </header>
      <div className="tabs" role="tablist" aria-label="Workshop projects" onKeyDown={onTabsKeyDown}>
        {PANELS.map((panel, panelIndex) => {
          const selected = panelIndex === index;
          return (
            <button
              key={panel.id}
              id={`tab-${panel.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${panel.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setIndex(panelIndex)}
            >
              {panel.label}
            </button>
          );
        })}
      </div>
      {PANELS.map((panel) => (
        <div
          key={panel.id}
          id={`panel-${panel.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${panel.id}`}
          hidden={panel.id !== current.id}
        >
          {panel.id === "quote" ? <SupplierQuote /> : null}
          {panel.id === "pegs" ? <PegBoard /> : null}
          {panel.id === "gallery" ? <WorkGallery /> : null}
          {panel.id === "cards" ? <SafetyCards /> : null}
          {panel.id === "mascot" ? <Mascot /> : null}
          {panel.id === "floor" ? <ShopFloor /> : null}
        </div>
      ))}
    </main>
  );
}
