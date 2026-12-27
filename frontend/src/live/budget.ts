/**
 * What this page may still ask Binance (F-117). An address may spend 2,400 points a minute; more brings a ban of minutes, and asking
 * during a ban makes it longer. A web page cannot read Binance's own counter (the header is not released to pages), so every request
 * is counted here, also those of the engine, which reports them. Large loads wait for their turn; prices and small requests go first.
 */
const HOST = "https://fapi.binance.com";
/** Points a minute for large loads, and for everything together. The rest is a reserve for other tabs. */
export const BULK_LIMIT = 1400, FULL_LIMIT = 2000;
const MINUTE = 60_000;

/** What a request costs, from Binance's list. Null: it does not count against this limit. */
export function costOf(url: string): number | null {
  if (!url.startsWith(HOST)) return null;
  const u = new URL(url), name = u.pathname.replace("/fapi/v1/", ""), one = u.searchParams.has("symbol"), limit = Number(u.searchParams.get("limit") ?? 500);
  if (u.pathname.startsWith("/futures/data/")) return 0;          // has a limit of its own
  switch (name) {
    case "klines": case "indexPriceKlines": case "markPriceKlines": case "premiumIndexKlines": return limit < 100 ? 1 : limit < 500 ? 2 : limit <= 1000 ? 5 : 10;
    case "depth": return limit <= 50 ? 2 : limit <= 100 ? 5 : limit <= 500 ? 10 : 20;
    case "aggTrades": return 20;
    case "ticker/24hr": return one ? 1 : 40;
    case "ticker/bookTicker": return one ? 2 : 5;
    case "premiumIndex": return one ? 1 : 10;
    case "ticker/price": return one ? 1 : 2;
    default: return 1;
  }
}

/** When a refusal ends: Binance writes the moment into its answer ("banned until 1798405734424"). */
export const banEnd = (body: string, now: number): number => {
  const said = Number(/until (\d{13})/.exec(body)?.[1]);
  return said > now ? said : now + MINUTE;
};

export class Budget {
  private spent: [at: number, points: number][] = [];
  private until = 0;
  private turn: Promise<void> = Promise.resolve();
  private heard = new Set<(until: number) => void>();
  private held = 0;
  constructor(private now: () => number = Date.now, private wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))) {}

  /** A load is being held back right now: the page says why it takes long. */
  get waiting(): boolean { return this.held > 0; }
  /** Points of the last minute. */
  used(): number {
    const from = this.now() - MINUTE;
    while (this.spent.length && this.spent[0]![0] <= from) this.spent.shift();
    return this.spent.reduce((a, [, p]) => a + p, 0);
  }
  add(points: number): void { if (points > 0) this.spent.push([this.now(), points]); }
  close(until: number): void { if (until > this.until) { this.until = until; this.heard.forEach((f) => f(until)); } }
  /** Told when a pause begins, so that the engine rests as well. */
  onClose(f: (until: number) => void): void { this.heard.add(f); }
  check(): void {
    if (this.until > this.now()) throw new Error(`Binance asks for a pause until ${new Date(this.until).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} (too many requests from this connection). What is already live keeps updating.`);
  }

  private async free(points: number, limit: number): Promise<void> {
    let waited = false;
    try {
      for (;;) {
        this.check();
        const used = this.used();
        if (used === 0 || used + points <= limit) return;
        if (!waited) { waited = true; this.held += 1; }
        await this.wait(Math.max(100, Math.min(2000, this.spent[0]![0] + MINUTE - this.now())));
      }
    } finally {
      if (waited) this.held -= 1;
    }
  }
  /** Waits until the points are free and books them. Large loads wait in a row, one behind the other. */
  async take(points: number): Promise<void> {
    if (points < 10) { await this.free(points, FULL_LIMIT); this.add(points); return; }
    const mine = this.turn.then(async () => { await this.free(points, BULK_LIMIT); this.add(points); });
    this.turn = mine.catch(() => {});
    return mine;
  }
  /** Waits until a load of the engine has room; the engine reports what it really spent. */
  room(points: number): Promise<void> {
    const mine = this.turn.then(() => this.free(points, BULK_LIMIT));
    this.turn = mine.catch(() => {});
    return mine;
  }
}

export const budget = new Budget();

/** fetch() for everything live: requests to Binance are counted and wait for their turn, all others pass. */
export const meteredFetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url, cost = costOf(url);
  if (cost === null) return fetch(input, init);
  await budget.take(cost);
  const r = await fetch(input, init);
  if (r.status === 418 || r.status === 429) {
    budget.close(banEnd(await r.clone().text().catch(() => ""), Date.now()));
    budget.check();
  }
  return r;
}) as typeof fetch;
