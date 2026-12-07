import { useState } from "react";
import { emptyBoard, otherPeg, place, statusText, winner, type Peg } from "./winner";

type SlotProps = {
  index: number;
  value: Peg | null;
  disabled: boolean;
  onPlay: (index: number) => void;
};

export function Slot({ index, value, disabled, onPlay }: SlotProps) {
  const label = value === "round" ? "Round" : value === "square" ? "Square" : "Empty";
  return (
    <button
      type="button"
      className="slot"
      disabled={disabled}
      aria-label={value ? `${label} peg in slot ${index + 1}` : `Empty slot ${index + 1}`}
      onClick={() => onPlay(index)}
    >
      <span className={`peg peg--${value ?? "empty"}`} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

type BoardProps = {
  cells: readonly (Peg | null)[];
  locked: boolean;
  onPlay: (index: number) => void;
};

export function Board({ cells, locked, onPlay }: BoardProps) {
  return (
    <div className="board" role="group" aria-label="Peg board">
      {cells.map((value, index) => (
        <Slot
          key={index}
          index={index}
          value={value}
          disabled={locked || value !== null}
          onPlay={onPlay}
        />
      ))}
    </div>
  );
}

type StatusProps = {
  text: string;
};

export function Status({ text }: StatusProps) {
  return (
    <p className="status" role="status">
      {text}
    </p>
  );
}

export function PegBoard() {
  const [cells, setCells] = useState(emptyBoard);
  const [turn, setTurn] = useState<Peg>("round");
  const result = winner(cells);

  function onPlay(index: number) {
    const next = place(cells, index, turn);
    if (!next) {
      return;
    }
    setCells(next);
    setTurn(otherPeg(turn));
  }

  function restart() {
    setCells(emptyBoard());
    setTurn("round");
  }

  return (
    <section className="panel" aria-labelledby="pegs-title">
      <h2 id="pegs-title">Peg board</h2>
      <p className="lede">Two peg shapes share a nine-hole board. Three in a line wins.</p>
      <Status text={statusText(cells, turn)} />
      <Board cells={cells} locked={result !== null} onPlay={onPlay} />
      <button type="button" onClick={restart}>
        Clear the board
      </button>
    </section>
  );
}
