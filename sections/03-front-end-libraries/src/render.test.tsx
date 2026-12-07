import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { SafetyCards } from "./cards/SafetyCards";
import { WorkGallery } from "./gallery/WorkGallery";
import { Mascot } from "./mascot/Mascot";
import { memoryStore } from "./mascot/mascot";
import { PegBoard } from "./pegs/PegBoard";
import { SupplierQuote } from "./quote/SupplierQuote";
import { ShopFloor } from "./shop/ShopFloor";

describe("rendered panels", () => {
  it("renders a tablist of real buttons with one selected tab", () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain(">Supplier quote<");
    expect(html).toContain("18.00 mark");
  });

  it("keeps every panel mounted and hides the inactive ones, so state survives a tab switch", () => {
    const html = renderToStaticMarkup(<App />);
    expect(html.match(/role="tabpanel"/g)).toHaveLength(6);
    expect(html.match(/role="tabpanel"[^>]*hidden/g)).toHaveLength(5);
    expect(html).toContain("Materials through the stock ledger");
  });

  it("draws nine peg slots with shape text", () => {
    const html = renderToStaticMarkup(<PegBoard />);
    expect(html.match(/Empty slot/g)).toHaveLength(9);
    expect(html).toContain("peg--empty");
    expect(html).toContain("Round peg to play.");
  });

  it("renders job and tool figures", () => {
    const html = renderToStaticMarkup(<WorkGallery />);
    expect(html.match(/<figure/g)).toHaveLength(11);
    expect(html).toContain("<figcaption>");
    expect(html).toContain("Cuts stock to length.");
  });

  it("shows a safety card front and keeps the back hidden", () => {
    const html = renderToStaticMarkup(<SafetyCards />);
    expect(html).toContain("When does the saw guard stay down?");
    expect(html).toContain("Back is hidden.");
    expect(html).not.toContain("<strong>");
  });

  it("shows a worried mascot from the shared stock", () => {
    const html = renderToStaticMarkup(<Mascot store={memoryStore()} ticker={() => () => undefined} />);
    expect(html).toContain("Mood is worried.");
    expect(html).toContain("Hide glue: 0 tin (out)");
  });

  it("lists ledger statuses on the shop floor", () => {
    const html = renderToStaticMarkup(<ShopFloor />);
    expect(html).toContain("Hide glue");
    expect(html).toContain(">out<");
    expect(html).toContain("Saw: 0");
    expect(html).toContain("Receive Pine board");
  });
});
