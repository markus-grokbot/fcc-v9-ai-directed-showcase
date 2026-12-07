export type Peg = "round" | "square";

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export type BoardCells = readonly (Peg | null)[];

export function emptyBoard(): (Peg | null)[] {
  return Array.from({ length: 9 }, () => null);
}

export function winner(cells: BoardCells): Peg | "draw" | null {
  for (const [a, b, c] of LINES) {
    const first = cells[a];
    if (first && first === cells[b] && first === cells[c]) {
      return first;
    }
  }
  if (cells.length === 9 && cells.every((cell) => cell !== null)) {
    return "draw";
  }
  return null;
}

/** Place a peg when the slot is empty and the game is still open. */
export function place(cells: BoardCells, index: number, turn: Peg): (Peg | null)[] | null {
  if (index < 0 || index > 8 || winner(cells) || cells[index]) {
    return null;
  }
  const next = cells.slice();
  next[index] = turn;
  return next;
}

export function otherPeg(turn: Peg): Peg {
  return turn === "round" ? "square" : "round";
}

export function statusText(cells: BoardCells, turn: Peg): string {
  const result = winner(cells);
  if (result === "draw") {
    return "The board is full. Draw.";
  }
  if (result === "round") {
    return "Round pegs take the line.";
  }
  if (result === "square") {
    return "Square pegs take the line.";
  }
  return turn === "round" ? "Round peg to play." : "Square peg to play.";
}
