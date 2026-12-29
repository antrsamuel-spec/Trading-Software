/** Funding, forced orders (liquidations) and open interest of one Binance perpetual, for condition alerts (D-176). */
import { beat, expectFeed, quit } from "./health";
import { heartbeat, STREAM_HOST, type FeedDeps } from "./feed";

export const DERIV_URL = (s: string) => `${STREAM_HOST}/market/stream?streams=${heartbeat(s)}/${s.toLowerCase()}@forceOrder`;
export const OI_HISTORY_URL = (s: string) => `https://fapi.binance.com/futures/data/openInterestHist?symbol=${s.toUpperCase()}&period=5m&limit=288`;
export const OI_URL = (s: string) => `https://fapi.binance.com/fapi/v1/openInterest?symbol=${s.toUpperCase()}`;

/** The day's 5-minute candles of the perpetual, which say how much of each was bought by those who did not wait. */
export const DELTA_URL = (s: string, now: number) => `https://fapi.binance.com/fapi/v1/klines?symbol=${s.toUpperCase()}&interval=5m&startTime=${now - (now % 86_400_000)}&limit=288`;

const SILENT_MS = 10_000, OI_EVERY_MS = 60_000, DAY_MS = 86_400_000, DELTA_EVERY_MS = 20_000;

/** Bought minus sold, in coins, over candle rows (volume in place 5, taker buy volume in place 9); null without figures. */
export function cumDeltaOf(rows: readonly unknown[][]): number | null {
  let sum = 0;
  for (const r of rows) sum += 2 * Number(r[9]) - Number(r[5]);
  return rows.length && Number.isFinite(sum) ? Number(sum.toFixed(6)) : null;
}
export interface Sample { time: number; value: number }
/** One forced order; `long` when a long position was closed (the exchange sold). */
export interface Liquidation { time: number; usd: number; long: boolean }

/** What one message of the stream says: funding in percent, or one forced order in dollars. */
export function readDeriv(message: unknown): { funding: number } | { liquidation: Liquidation } | null {
  const d = (message as { data?: { e?: string; r?: string; o?: { T?: number; q?: string; ap?: string; S?: string } } } | null)?.data;
  if (d?.e === "markPriceUpdate" && d.r) {
    const rate = Number(d.r);
    return Number.isFinite(rate) ? { funding: Number((rate * 100).toFixed(8)) } : null;
  }
  if (d?.e === "forceOrder" && d.o) {
    const usd = Number(d.o.q) * Number(d.o.ap), time = Number(d.o.T);
    return usd > 0 && time > 0 ? { liquidation: { time, usd, long: d.o.S === "SELL" } } : null;
  }
  return null;
}

/** Open-interest figures with `more` added: one per moment, oldest first, no older than a day. */
export function addInterest(list: readonly Sample[], more: readonly Sample[]): Sample[] {
  const byTime = new Map<number, number>();
  for (const x of [...list, ...more]) if (Number.isFinite(x.time) && Number.isFinite(x.value) && x.value > 0) byTime.set(x.time, x.value);
  const newest = Math.max(0, ...byTime.keys());
  return [...byTime].filter(([t]) => t >= newest - DAY_MS + 1).sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value }));
}

export class DerivFeed {
  funding: number | null = null;
  /** Forced orders seen since the feed opened, for up to a day. */
  liquidations: Liquidation[] = [];
  openInterest: Sample[] = [];
  /** When the stream was first heard since it was opened. */
  since: number | null = null;
  private lastMessage = 0;
  private lastInterest = 0;
  private ws: WebSocket | null = null;
  private refs = 0;
  private retries = 0;
  private retry: ReturnType<typeof setTimeout> | null = null;
  private poll: ReturnType<typeof setInterval> | null = null;
  private delta: number | null = null;
  private lastDelta = 0;
  private deltaPoll: ReturnType<typeof setInterval> | null = null;

  constructor(readonly symbol: string, private withInterest: boolean,
    private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: globalThis.fetch.bind(globalThis), now: () => Date.now() }) {}

  /** The stream is current. */
  live(): boolean { return this.d.now() - this.lastMessage <= SILENT_MS; }
  /** The newest open-interest figure was fetched recently. */
  interestLive(): boolean { return this.d.now() - this.lastInterest <= 3 * OI_EVERY_MS; }

  /** Cumulative delta since midnight UTC, if fetched recently and today. */
  cumDelta(): number | null {
    const now = this.d.now();
    return now - this.lastDelta <= 3 * DELTA_EVERY_MS && Math.floor(now / DAY_MS) === Math.floor(this.lastDelta / DAY_MS) ? this.delta : null;
  }

  subscribe(interest: boolean, delta = false): () => void {
    this.refs += 1;
    if (this.refs === 1) this.connect();
    if ((interest || this.withInterest) && !this.poll) { this.withInterest = true; void this.history(); this.poll = setInterval(() => void this.interest(), OI_EVERY_MS); void this.interest(); }
    if (delta && !this.deltaPoll) { this.deltaPoll = setInterval(() => void this.deltaNow(), DELTA_EVERY_MS); void this.deltaNow(); }
    return () => { if (--this.refs <= 0) this.stop(); };
  }

  private connect(): void {
    const id = `deriv:${this.symbol}`;
    expectFeed(id, "prices", `${this.symbol} funding and liquidations`, () => { this.close(); this.connect(); }, this.d.now());
    try { this.ws = new this.d.WebSocket(DERIV_URL(this.symbol)); } catch { this.later(); return; }
    this.ws.onmessage = (e: MessageEvent) => {
      let parsed: unknown;
      try { parsed = JSON.parse(e.data as string); } catch { return; }
      const got = readDeriv(parsed);
      if (!got) return;
      this.lastMessage = this.d.now();
      this.since ??= this.lastMessage;
      this.retries = 0;
      beat(id, this.lastMessage);
      if ("funding" in got) this.funding = got.funding;
      else this.liquidations = [...this.liquidations.filter((x) => x.time > this.lastMessage - DAY_MS), got.liquidation];
    };
    this.ws.onclose = () => this.later();
  }

  private later(): void {
    this.ws = null;
    if (this.retry || this.refs <= 0) return;
    this.retry = setTimeout(() => { this.retry = null; this.connect(); }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }

  private close(): void {
    if (this.retry) { clearTimeout(this.retry); this.retry = null; }
    if (!this.ws) return;
    this.ws.onclose = null; this.ws.onmessage = null;
    try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
  }

  private stop(): void {
    this.refs = 0;
    this.close();
    if (this.poll) { clearInterval(this.poll); this.poll = null; }
    if (this.deltaPoll) { clearInterval(this.deltaPoll); this.deltaPoll = null; }
    this.lastDelta = 0;
    this.funding = null;
    this.since = null;
    quit(`deriv:${this.symbol}`);
  }

  private async json(url: string): Promise<unknown> {
    const r = await this.d.fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  private async history(): Promise<void> {
    try {
      const rows = await this.json(OI_HISTORY_URL(this.symbol)) as { timestamp: number; sumOpenInterest: string }[];
      this.openInterest = addInterest(this.openInterest, rows.map((r) => ({ time: r.timestamp, value: Number(r.sumOpenInterest) })));
    } catch { /* the figures polled from now on are enough, only later */ }
  }

  private async deltaNow(): Promise<void> {
    try {
      const now = this.d.now();
      this.delta = cumDeltaOf(await this.json(DELTA_URL(this.symbol, now)) as unknown[][]);
      this.lastDelta = now;
    } catch { /* unknown after three misses */ }
  }

  private async interest(): Promise<void> {
    try {
      const r = await this.json(OI_URL(this.symbol)) as { time: number; openInterest: string };
      this.openInterest = addInterest(this.openInterest, [{ time: r.time, value: Number(r.openInterest) }]);
      this.lastInterest = this.d.now();
    } catch { /* stale after three misses */ }
  }
}

const feeds = new Map<string, DerivFeed>();
export function derivFeed(symbol: string): DerivFeed {
  let f = feeds.get(symbol);
  if (!f) { f = new DerivFeed(symbol, false); feeds.set(symbol, f); }
  return f;
}
