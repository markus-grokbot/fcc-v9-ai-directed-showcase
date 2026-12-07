declare module "../../../site/02-javascript/ledger/ledger.js" {
  export class StockLedger {
    constructor(items?: Array<{ name: string; quantity: number }>);
    receive(item: string, qty: number): void;
    issue(item: string, qty: number): void;
    quantity(item: string): number;
    status(item: string): "out" | "low" | "in stock";
    readonly history: Array<{ item: string; qty: number; action: "receive" | "issue" }>;
  }
}

declare module "../../../site/02-javascript/tool-vote/vote.js" {
  export class Poll {
    constructor(options: string[]);
    options: string[];
    cast(voter: string, option: string): void;
    tally(): Record<string, number>;
    winners(): string[];
  }
}

declare module "../../../site/02-javascript/job-notes/markdown.js" {
  export function toHtml(text: string): string;
}
