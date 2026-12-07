import { describe, expect, it } from "vitest";
import cardsJson from "./cards.fixture.json";
import { parseCards, markAgain, markKnew, quizDone, quizProgress, revealCard, startQuiz } from "./cards/quiz";
import { exhibitsFrom, filterByTag } from "./gallery/exhibits";
import { toHtml } from "./legacy";
import { StockLedger } from "./legacy";
import {
  attachTicker,
  browserStore,
  deriveMood,
  fallbackMascot,
  feed,
  ledgerFromStock,
  loadMascot,
  memoryStore,
  reduceEnergy,
  REST_ENERGY,
  saveMascot,
} from "./mascot/mascot";
import { applyMove } from "./moves";
import { emptyBoard, LINES, place, winner, type Peg } from "./pegs/winner";
import { convert, formatTotal, parseQuantity, quoteFor } from "./quote/convert";
import rates from "./rates.fixture.json";
import type { RatesTable } from "./quote/convert";
import { castToolVote, floorRows, statusesMatch, toolPoll } from "./shop/shop";
import { nextTab, PANELS } from "./tabs";
import { workshop } from "./workshop";

const table = rates as RatesTable;

describe("tabs", () => {
  it("moves right and wraps", () => {
    expect(nextTab(0, "ArrowRight", 6)).toBe(1);
    expect(nextTab(5, "ArrowRight", 6)).toBe(0);
  });

  it("moves left and wraps", () => {
    expect(nextTab(0, "ArrowLeft", 6)).toBe(5);
    expect(nextTab(3, "ArrowUp", 6)).toBe(2);
  });

  it("jumps with Home and End", () => {
    expect(nextTab(4, "Home", PANELS.length)).toBe(0);
    expect(nextTab(1, "End", PANELS.length)).toBe(PANELS.length - 1);
  });

  it("ignores keys that are not tab keys", () => {
    expect(nextTab(2, "a", 6)).toBeNull();
    expect(nextTab(2, "Enter", 6)).toBeNull();
  });
});

describe("convert", () => {
  it("prices one pine board in marks", () => {
    const quote = quoteFor("1", "Pine board", "mark", table);
    expect(quote).toEqual({ ok: true, total: 18, label: "18.00 mark" });
  });

  it("applies the crown rate", () => {
    expect(convert(2, 6, 2)).toBe(24);
    expect(formatTotal(24, "crown")).toBe("24.00 crown");
  });

  it("applies the florin rate with two decimals", () => {
    const quote = quoteFor("1", "Hide glue", "florin", table);
    expect(quote.ok).toBe(true);
    if (quote.ok) {
      expect(quote.label).toBe("4.50 florin");
    }
  });

  it("rejects a negative quantity without producing NaN", () => {
    expect(parseQuantity("-2")).toEqual({ ok: false, message: "Quantity cannot be negative." });
    const quote = quoteFor("-2", "Oak strip", "mark", table);
    expect(quote.ok).toBe(false);
    if (!quote.ok) {
      expect(quote.message).not.toContain("NaN");
    }
  });

  it("rejects blank and non-numeric quantities", () => {
    expect(quoteFor("  ", "Beeswax", "mark", table).ok).toBe(false);
    expect(quoteFor("many", "Beeswax", "mark", table)).toMatchObject({
      ok: false,
      message: "Quantity must be a number.",
    });
  });

  it("rejects an unknown currency", () => {
    expect(quoteFor("1", "Pine board", "ducat", table)).toMatchObject({
      ok: false,
      message: "That currency is not on the board.",
    });
  });
});

describe("peg board", () => {
  it.each(LINES.map((line, index) => ({ index, line })))("round pegs win on line $index", ({ line }) => {
    const cells = emptyBoard();
    for (const slot of line) {
      cells[slot] = "round";
    }
    expect(winner(cells)).toBe("round");
  });

  it("square pegs win on a column", () => {
    const cells = emptyBoard();
    cells[1] = "square";
    cells[4] = "square";
    cells[7] = "square";
    expect(winner(cells)).toBe("square");
  });

  it("reports a draw when the board is full without three in a line", () => {
    const pattern: Peg[] = ["round", "square", "round", "round", "square", "square", "square", "round", "round"];
    expect(winner(pattern)).toBe("draw");
  });

  it("stays open while empty slots remain", () => {
    expect(winner(emptyBoard())).toBeNull();
  });

  it("refuses a filled slot and a finished board", () => {
    const cells = emptyBoard();
    cells[0] = "round";
    expect(place(cells, 0, "square")).toBeNull();
    const won = emptyBoard();
    won[0] = "round";
    won[1] = "round";
    won[2] = "round";
    expect(place(won, 4, "square")).toBeNull();
  });
});

describe("gallery", () => {
  const items = exhibitsFrom(workshop);

  it("builds a card for every job and tool", () => {
    expect(items).toHaveLength(workshop.jobs.length + workshop.tools.length);
    expect(items.filter((item) => item.tag === "job")).toHaveLength(3);
    expect(items.filter((item) => item.tag === "tool")).toHaveLength(8);
    expect(items[0]).toMatchObject({ title: "shelf", tag: "job" });
  });

  it("filters by tag and keeps the all view", () => {
    expect(filterByTag(items, "job").every((item) => item.tag === "job")).toBe(true);
    expect(filterByTag(items, "tool")).toHaveLength(8);
    expect(filterByTag(items, "all")).toHaveLength(items.length);
  });
});

describe("safety cards", () => {
  it("loads at least eight typed cards", () => {
    const cards = parseCards(cardsJson);
    expect(cards.length).toBeGreaterThanOrEqual(8);
    expect(cards[0]?.front.length).toBeGreaterThan(0);
  });

  it("reveals, scores a known card, and finishes the pack", () => {
    const cards = parseCards(cardsJson).slice(0, 2);
    let state = startQuiz(cards);
    expect(quizDone(state)).toBe(false);
    state = markKnew(state);
    expect(state.knew).toBe(0);
    state = revealCard(state);
    state = markKnew(state);
    state = revealCard(state);
    state = markKnew(state);
    expect(quizDone(state)).toBe(true);
    expect(quizProgress(state)).toBe("Final score: 2 knew, 0 again.");
  });

  it("sends an again card to the back of the queue", () => {
    const cards = parseCards(cardsJson).slice(0, 2);
    let state = revealCard(startQuiz(cards));
    const first = state.queue[0]?.id;
    state = markAgain(state);
    expect(state.misses).toBe(1);
    expect(state.revealed).toBe(false);
    expect(state.queue.at(-1)?.id).toBe(first);
  });

  it("renders the back through the section 2 markdown converter", () => {
    const cards = parseCards(cardsJson);
    const guard = cards.find((card) => card.id === "guard");
    const html = toHtml(guard?.back ?? "");
    expect(html).toContain("<strong>Keep the guard down</strong>");
    expect(toHtml("<script>alert(1)</script>")).not.toContain("<script>");
  });
});

describe("mascot", () => {
  const names = workshop.materials.map((material) => material.name);

  it("starts worried while any material is out", () => {
    const ledger = new StockLedger(workshop.materials);
    expect(deriveMood(ledger, names, 4)).toBe("worried");
  });

  it("turns calm after the empty bins are fed, and hungry when energy drops", () => {
    const ledger = new StockLedger(workshop.materials);
    expect(feed(ledger, "Hide glue").ok).toBe(true);
    expect(feed(ledger, "Beeswax").ok).toBe(true);
    expect(deriveMood(ledger, names, 4)).toBe("calm");
    expect(deriveMood(ledger, names, reduceEnergy(reduceEnergy(4)))).toBe("hungry");
  });

  it("lets worry outrank hunger", () => {
    const ledger = new StockLedger(workshop.materials);
    expect(deriveMood(ledger, names, 0)).toBe("worried");
  });

  it("persists energy and stock through an in-memory store", () => {
    const store = memoryStore();
    const ledger = new StockLedger(workshop.materials);
    feed(ledger, "Hide glue");
    const stock = { ...fallbackMascot(workshop.materials).stock, "Hide glue": ledger.quantity("Hide glue") };
    saveMascot(store, { energy: 1, stock });
    const loaded = loadMascot(store, fallbackMascot(workshop.materials));
    expect(loaded.energy).toBe(1);
    expect(loaded.stock["Hide glue"]).toBe(1);
    const restored = ledgerFromStock(workshop.materials, loaded.stock);
    expect(restored.status("Hide glue")).toBe("low");
    expect(restored.status("Beeswax")).toBe("out");
  });

  it("falls back when the stored record is corrupt", () => {
    const store = memoryStore();
    store.setItem("workshop-mascot", "{");
    const loaded = loadMascot(store, fallbackMascot(workshop.materials, REST_ENERGY));
    expect(loaded.energy).toBe(REST_ENERGY);
    expect(loaded.stock["Pine board"]).toBe(24);
  });

  it("uses a memory store when the host storage throws", () => {
    const broken = {
      getItem() {
        return null;
      },
      setItem() {
        throw new Error("blocked");
      },
    };
    const safe = browserStore(broken);
    expect(() => safe.setItem("k", "v")).not.toThrow();
    expect(safe.getItem("k")).toBe("v");
  });

  it("calls the ticker and returns its cleanup", () => {
    let ran = 0;
    let cleaned = false;
    const stop = attachTicker(
      () => {
        ran += 1;
      },
      1000,
      (callback) => {
        callback();
        return () => {
          cleaned = true;
        };
      },
    );
    expect(ran).toBe(1);
    stop();
    expect(cleaned).toBe(true);
  });
});

describe("shop floor", () => {
  it("matches every ledger status to the workshop json", () => {
    const ledger = new StockLedger(workshop.materials);
    expect(statusesMatch(ledger, workshop.materials)).toBe(true);
    const rows = floorRows(ledger, workshop.materials);
    expect(rows.find((row) => row.name === "Hide glue")?.status).toBe("out");
    expect(rows.find((row) => row.name === "Oak strip")?.status).toBe("low");
    expect(rows.find((row) => row.name === "Pine board")?.status).toBe("in stock");
  });

  it("surfaces an insufficient-stock error and leaves the bin unchanged", () => {
    const ledger = new StockLedger(workshop.materials);
    const result = applyMove(ledger, "issue", "Hide glue", 1);
    expect(result).toEqual({ ok: false, message: "Insufficient stock" });
    expect(ledger.quantity("Hide glue")).toBe(0);
  });

  it("surfaces a non-positive quantity", () => {
    const ledger = new StockLedger(workshop.materials);
    expect(applyMove(ledger, "receive", "Pine board", 0)).toEqual({
      ok: false,
      message: "Quantity must be a positive whole number",
    });
    expect(applyMove(ledger, "issue", "Pine board", -3).ok).toBe(false);
    expect(applyMove(ledger, "receive", "Pine board", 1.5).ok).toBe(false);
  });

  it("allows one vote per voter and tallies the tool", () => {
    const poll = toolPoll(workshop.tools);
    expect(castToolVote(poll, "bench-a", "Lathe").ok).toBe(true);
    expect(castToolVote(poll, "bench-a", "Saw")).toEqual({
      ok: false,
      message: "Voter has already voted",
    });
    expect(poll.tally().Lathe).toBe(1);
    expect(poll.tally().Saw).toBe(0);
  });

  it("rejects a blank bench tag and an unknown tool", () => {
    const poll = toolPoll(workshop.tools);
    expect(castToolVote(poll, "  ", "Saw").ok).toBe(false);
    expect(castToolVote(poll, "bench-b", "Mallet")).toEqual({
      ok: false,
      message: "Unknown option",
    });
  });
});
