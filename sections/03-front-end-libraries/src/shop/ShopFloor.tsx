import { useMemo, useState } from "react";
import { StockLedger } from "../legacy";
import { applyMove } from "../moves";
import { workshop } from "../workshop";
import { castToolVote, floorRows, toolPoll } from "./shop";

export function ShopFloor() {
  const ledger = useMemo(() => new StockLedger(workshop.materials.map((item) => ({ name: item.name, quantity: item.quantity }))), []);
  const poll = useMemo(() => toolPoll(workshop.tools), []);
  const [, setRevision] = useState(0); // re-render after the ledger or poll changes
  const [moves, setMoves] = useState(0);
  const [notice, setNotice] = useState("");
  const [voter, setVoter] = useState("");
  const [option, setOption] = useState(workshop.tools[0]?.name ?? "");
  const rows = floorRows(ledger, workshop.materials);
  const tally = poll.tally();

  function move(action: "receive" | "issue", item: string) {
    const result = applyMove(ledger, action, item, 1);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setNotice(`${action} 1 ${item}.`);
    setMoves((value) => value + 1);
    setRevision((value) => value + 1);
  }

  function vote() {
    const result = castToolVote(poll, voter, option);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setNotice(`${voter.trim()} voted for ${option}.`);
    setRevision((value) => value + 1);
  }

  return (
    <section className="panel" aria-labelledby="floor-title">
      <h2 id="floor-title">Shop floor</h2>
      <p className="lede">Stock moves through the ledger. The bench votes on the next tool.</p>
      {notice ? (
        <p className="meta" role="alert">
          {notice}
        </p>
      ) : null}
      <div className="table-wrap" role="region" aria-label="Materials table" tabIndex={0}>
      <table className="sheet">
        <caption>Materials through the stock ledger</caption>
        <thead>
          <tr>
            <th scope="col">Material</th>
            <th scope="col">Quantity</th>
            <th scope="col">Status</th>
            <th scope="col">Move</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              <td>
                {row.quantity} {row.unit}
              </td>
              <td>{row.status}</td>
              <td className="row">
                <button type="button" onClick={() => move("receive", row.name)}>
                  Receive {row.name}
                </button>
                <button type="button" onClick={() => move("issue", row.name)}>
                  Issue {row.name}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          vote();
        }}
      >
        <h3>Which tool to buy next</h3>
        <div className="field">
          <label htmlFor="bench-tag">Bench tag</label>
          <input
            id="bench-tag"
            value={voter}
            autoComplete="off"
            onChange={(event) => setVoter(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="tool-choice">Tool</label>
          <select id="tool-choice" value={option} onChange={(event) => setOption(event.target.value)}>
            {workshop.tools.map((tool) => (
              <option key={tool.name} value={tool.name}>
                {tool.name}
              </option>
            ))}
          </select>
        </div>
        <button type="submit">Cast vote</button>
      </form>
      <ul className="tally" aria-live="polite">
        {workshop.tools.map((tool) => (
          <li key={tool.name}>
            {tool.name}: {tally[tool.name] ?? 0}
          </li>
        ))}
      </ul>
      <p className="meta">Moves recorded: {moves}</p>
    </section>
  );
}
