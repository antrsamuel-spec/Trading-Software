/**
 * Live order book and trades for one Binance futures market, shared by every chart that shows it (D-098).
 *
 * Two WebSocket connections to Binance (measured 2026-11-30, F-070): the depth stream on the `/public`
 * path and aggregated trades on the `/market` path (the old path no longer sends aggregated trades),
 * plus a REST snapshot of 1,000 levels a side to start the local book. Charts subscribe; when the last
 * one leaves, the connections close after a grace period. The recorded columns stay in memory for the
 * rest of the visit so that coming back to the chart shows what was recorded before.
 *
 * Only created by the chart after the first-visit notice was confirmed (the Chart tab needs the market
 * list, which loads after it, D-094).
 */
import { beat, expectFeed, gap, quit } from "./health";
import { meteredFetch } from "./budget";
import { HeatStore, niceRow } from "./heatStore";
import { LocalBook, type DepthEvent, type DepthSnapshot } from "./orderBook";
import type { Trade } from "./tape";

export const STREAM_HOST = "wss://fstream.binance.com";
/** Sent once a second for every market, whether anybody trades or not: it tells a quiet market from a dead connection (F-114). */
export const heartbeat = (s: string) => `${s.toLowerCase()}@markPrice@1s`;
/** The `/public` path has no mark price: the top of Bitcoin's book, twice a second, does the same there. */
const BOOK_HEARTBEAT = "btcusdt@depth5@500ms";
const depthStream = (s: string) => `${s.toLowerCase()}@depth@100ms`;
export const DEPTH_URL = (s: string) => `${STREAM_HOST}/public/stream?streams=${depthStream(s)}/${BOOK_HEARTBEAT}`;
export const TRADES_URL = (s: string) => `${STREAM_HOST}/market/stream?streams=${s.toLowerCase()}@aggTrade/${heartbeat(s)}`;
export const SNAPSHOT_URL = (s: string) => `https://fapi.binance.com/fapi/v1/depth?symbol=${s.toUpperCase()}&limit=1000`;

export const RECENT_TRADES_URL = (s: string) => `https://fapi.binance.com/fapi/v1/aggTrades?symbol=${s.toUpperCase()}&limit=1000`;
/** Trades kept in memory per market for the Orderbook chart (D-099). */
const MAX_TRADES = 50_000;

/** Keep the connections this long after the last chart stops showing the market. */
export const GRACE_MS = 120_000;
/** Fetch a fresh snapshot when the price is this close to the edge of the last one (share of its half-width). */
const REFRESH_EDGE = 0.35;
const MIN_REFRESH_MS = 60_000;
const PRUNE_FRACTION = 0.05;
/** At most one order-book download per this many ms (weight 20 each; Binance answers 429 when pushed, F-070). */
const MIN_SNAPSHOT_GAP_MS = 5_000;
/** After a 429 or 418 from Binance, wait this long before asking again. */
const RATE_LIMIT_WAIT_MS = 60_000;

export type FeedState = "connecting" | "syncing" | "live" | "reconnecting" | "stopped" | "error";

export interface FeedStatus {
  state: FeedState;
  message: string | null;
  /** Local clock (ms) of the last message from Binance; of the two connections the one that has been silent for longer counts. */
  lastMessage: number;
  /** Exchange time minus local time (ms) */
  clockOffset: number;
  snapshots: number;
  gaps: number;
}

export interface FeedDeps {
  WebSocket: typeof WebSocket;
  fetch: typeof fetch;
  now: () => number;
}

const defaultDeps = (): FeedDeps => ({ WebSocket: globalThis.WebSocket, fetch: meteredFetch, now: () => Date.now() });

export class LiveFeed {
  readonly book = new LocalBook();
  store: HeatStore | null = null;
  coverLo = NaN;
  coverHi = NaN;
  status: FeedStatus = { state: "stopped", message: null, lastMessage: 0, clockOffset: 0, snapshots: 0, gaps: 0 };
  /** Trades received, oldest first, and the volume traded at each price (D-099). */
  readonly trades: Trade[] = [];
  readonly traded = new Map<number, { buy: number; sell: number }>();
  /** Counts trades ever added (`trades` drops its oldest entries). */
  tradeCount = 0;
  /** Raised when trades were put in between: whatever is drawn from `trades` has to be rebuilt. */
  tradesVersion = 0;
  private lastTradeId = 0;
  private seededTrades = false;
  private listeners = new Set<() => void>();
  private sockets: WebSocket[] = [];
  private refs = 0;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private fetching = false;
  /** Local clock of the last message on each of the two connections. */
  private heard = { book: 0, trades: 0 };
  private tradesHeard = false;
  /** A trade has come over the stream before: only then is a jump in the numbering a gap, not the join with the downloaded ones. */
  private streamed = false;
  private lastSnapshotAt = 0;
  private lastFetchAt = -Infinity;
  private fetchTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private generation = 0;

  constructor(readonly symbol: string, readonly tick: number, private deps: FeedDeps = defaultDeps()) {}

  /** Exchange time now (ms). */
  now(): number {
    return this.deps.now() + this.status.clockOffset;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    this.refs += 1;
    if (this.stopTimer) { clearTimeout(this.stopTimer); this.stopTimer = null; }
    if (this.status.state === "stopped" || this.status.state === "error") this.start();
    return () => {
      this.listeners.delete(fn);
      this.refs -= 1;
      if (this.refs <= 0 && !this.stopTimer) this.stopTimer = setTimeout(() => this.stop(), GRACE_MS);
    };
  }

  start(): void {
    this.closeSockets();
    const gen = ++this.generation;
    this.heard = { book: this.deps.now(), trades: this.deps.now() };
    this.book.reset();
    this.setState("connecting", null);
    this.tradesHeard = false;
    const again = () => this.start();
    expectFeed(`book:${this.symbol}`, "book", `${this.symbol} order book`, again, this.deps.now());
    expectFeed(`trades:${this.symbol}`, "trades", `${this.symbol} trades`, undefined, this.deps.now());
    const { WebSocket: WS } = this.deps;
    let depth: WebSocket, trades: WebSocket;
    try {
      depth = new WS(DEPTH_URL(this.symbol));
      trades = new WS(TRADES_URL(this.symbol));
    } catch (e) {
      this.setState("error", `Could not open the live connection to Binance: ${String(e)}`);
      return;
    }
    this.sockets = [depth, trades];
    depth.onmessage = (m) => { if (gen === this.generation) this.onDepth(m.data); };
    trades.onmessage = (m) => { if (gen === this.generation) this.onTrade(m.data); };
    for (const ws of this.sockets) {
      ws.onopen = () => { if (gen === this.generation && this.status.state === "connecting") this.setState("syncing", null); };
      ws.onclose = () => { if (gen === this.generation) this.scheduleReconnect(); };
      ws.onerror = () => { /* followed by onclose */ };
    }
    this.ticker = setInterval(() => this.onTick(), 500);
  }

  stop(): void {
    this.stopTimer = null;
    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
    if (this.fetchTimer) { clearTimeout(this.fetchTimer); this.fetchTimer = null; }
    this.generation += 1;
    this.closeSockets();
    this.book.reset();
    this.tradesHeard = false;
    quit(`book:${this.symbol}`);
    quit(`trades:${this.symbol}`);
    this.setState("stopped", null);
  }

  /** Feed raw stream messages (also used by the tests). */
  onDepth(raw: string): void {
    const msg = JSON.parse(raw) as { stream?: string; data?: DepthEvent } & Partial<DepthEvent>;
    const ev = (msg.data ?? msg) as DepthEvent;
    this.seen("book", ev.E);
    if (msg.stream && msg.stream !== depthStream(this.symbol)) {
      // Nothing has changed in a quiet book yet: it starts from a snapshot all the same.
      if (!this.book.synced && !this.fetching) void this.fetchSnapshot();
      return;
    }
    const result = this.book.onEvent(ev);
    if (result === "gap") {
      this.status.gaps += 1;
      gap(`book:${this.symbol}`);
      this.setState("syncing", "The stream skipped updates; reloading the order book.");
      this.book.reset();
      this.book.onEvent(ev);
      void this.fetchSnapshot();
      return;
    }
    if (result === "buffered" && !this.fetching) {
      void this.fetchSnapshot();
      return;
    }
    if (result === "applied") this.advance(ev.E);
  }

  onTrade(raw: string): void {
    const msg = JSON.parse(raw) as { data?: TradeEvent } & Partial<TradeEvent>;
    const t = (msg.data ?? msg) as TradeEvent;
    this.seen("trades", t.E);
    if (t.e && t.e !== "aggTrade") return;   // the heartbeat
    this.store?.addTrade(Number(t.p), Number(t.q), t.m, t.T);
    if (!(t.a > this.lastTradeId)) return;
    // Aggregated trade ids are consecutive: a jump means trades were missed while the connection was down.
    if (this.seededTrades && this.lastTradeId && t.a > this.lastTradeId + 1) { if (this.streamed) gap(`trades:${this.symbol}`); void this.fillTrades(this.lastTradeId); }
    this.lastTradeId = t.a;
    this.streamed = true;
    const trade = toTrade(t);
    this.trades.push(trade);
    this.tradeCount += 1;
    this.countVolume(trade);
    if (this.trades.length > MAX_TRADES) this.trades.splice(0, MAX_TRADES / 10);
  }

  /** Load the newest 1,000 trades once, so the Orderbook chart does not start empty. */
  async seedTrades(): Promise<void> {
    if (this.seededTrades) return;
    this.seededTrades = true;
    if (!(await this.fillTrades(0))) this.seededTrades = false;   // asked again the next time the screen opens
  }

  private async fillTrades(after: number): Promise<boolean> {
    try {
      const res = await this.deps.fetch(RECENT_TRADES_URL(this.symbol));
      if (!res.ok) return false;
      const recent = (await res.json()) as TradeEvent[];
      // Only now, after the last wait: trades keep arriving while the answer is read (F-083).
      const have = new Set(this.trades.map((t) => t.id));
      const missing = recent.map(toTrade).filter((t) => t.id > after && !have.has(t.id));
      if (!missing.length) return true;
      for (const t of missing) this.countVolume(t);
      this.trades.push(...missing);
      this.trades.sort((a, b) => a.id - b.id);
      this.lastTradeId = this.trades[this.trades.length - 1]!.id;
      this.tradeCount += missing.length;
      this.tradesVersion += 1;
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  private countVolume(t: Trade): void {
    const v = this.traded.get(t.p) ?? { buy: 0, sell: 0 };
    if (t.sell) v.sell += t.q; else v.buy += t.q;
    this.traded.set(t.p, v);
  }

  private seen(from: "book" | "trades", exchangeTime: number): void {
    const local = this.deps.now();
    this.heard[from] = local;
    if (from === "trades") this.tradesHeard = true;
    beat(`${from}:${this.symbol}`, local, exchangeTime);
    this.status.lastMessage = Math.min(this.heard.book, this.heard.trades);
    if (Number.isFinite(exchangeTime)) {
      // Latency only ever delays messages: keep the smallest offset seen recently, so the newest
      // column never sits in the future.
      const off = exchangeTime - local;
      this.status.clockOffset = this.status.snapshots === 0 && this.status.clockOffset === 0 ? off
        : Math.min(off, this.status.clockOffset + 5);
    }
  }

  /** Whether trades are arriving. The order book is a connection of its own and says nothing about them. */
  tradesLive(): boolean {
    return this.tradesHeard && this.deps.now() - this.heard.trades <= 15_000;
  }

  private onTick(): void {
    if (!this.book.synced) return;
    // Quiet market: close columns on the local clock too.
    this.advance(this.now() - 300);
  }

  private advance(exchangeNow: number): void {
    if (!this.store) return;
    const closed = this.store.tick(exchangeNow, this.book, this.coverLo, this.coverHi);
    if (!closed) return;
    const bid = this.book.bestBid(), ask = this.book.bestAsk();
    if (bid !== null && ask !== null) {
      const mid = (bid + ask) / 2;
      if (this.store.columns.length % 20 === 0) this.book.prune(mid, PRUNE_FRACTION);
      const half = (this.coverHi - this.coverLo) / 2;
      const near = Math.min(mid - this.coverLo, this.coverHi - mid) < half * REFRESH_EDGE;
      if (near && this.deps.now() - this.lastSnapshotAt > MIN_REFRESH_MS && !this.fetching) {
        // The price moved towards the edge of what the snapshot covered: start again from a new one.
        this.book.reset();
        this.setState("syncing", null);
      }
    }
    this.emit();
  }

  private async fetchSnapshot(): Promise<void> {
    if (this.fetching || this.fetchTimer) return;
    const gen = this.generation;
    const wait = this.lastFetchAt + MIN_SNAPSHOT_GAP_MS - this.deps.now();
    if (wait > 0) {
      // Too soon after the last download: try once the gap has passed (events keep buffering meanwhile).
      this.fetchTimer = setTimeout(() => { this.fetchTimer = null; if (gen === this.generation && !this.book.synced) void this.fetchSnapshot(); }, wait);
      return;
    }
    this.fetching = true;
    this.lastFetchAt = this.deps.now();
    try {
      const res = await this.deps.fetch(SNAPSHOT_URL(this.symbol));
      if (res.status === 429 || res.status === 418) {
        this.lastFetchAt = this.deps.now() + RATE_LIMIT_WAIT_MS;
        throw new Error(`Binance asks to slow down (${res.status}); trying again in a minute`);
      }
      if (!res.ok) throw new Error(`Binance answered ${res.status}`);
      const snap = (await res.json()) as DepthSnapshot;
      if (gen !== this.generation) return;
      this.lastSnapshotAt = this.deps.now();
      if (!this.book.applySnapshot(snap)) {
        // The buffered events did not connect to the snapshot yet: try again shortly.
        this.fetching = false;
        void this.fetchSnapshot();
        return;
      }
      this.status.snapshots += 1;
      this.retries = 0;
      const lastBid = snap.bids[snap.bids.length - 1], lastAsk = snap.asks[snap.asks.length - 1];
      this.coverLo = lastBid ? Number(lastBid[0]) : NaN;
      this.coverHi = lastAsk ? Number(lastAsk[0]) : NaN;
      if (!this.store) {
        const bid = this.book.bestBid() ?? Number(snap.bids[0]?.[0]);
        this.store = new HeatStore(niceRow(bid, this.tick));
      }
      this.setState("live", null);
    } catch (e) {
      if (gen !== this.generation) return;
      this.setState("error", `Could not load the order book from Binance (${e instanceof Error ? e.message : String(e)}).`);
      this.scheduleReconnect();
    } finally {
      this.fetching = false;
    }
  }

  private scheduleReconnect(): void {
    if (this.retryTimer || this.status.state === "stopped") return;
    this.closeSockets();
    this.book.reset();
    const wait = Math.min(30_000, 1000 * 2 ** this.retries);
    this.retries += 1;
    if (this.status.state !== "error") {
      this.setState("reconnecting", `Connection to Binance lost; trying again in ${Math.round(wait / 1000)} s.`);
    }
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.refs > 0 || this.stopTimer) this.start();
    }, wait);
  }

  private closeSockets(): void {
    if (this.ticker) { clearInterval(this.ticker); this.ticker = null; }
    for (const ws of this.sockets) {
      ws.onclose = null; ws.onmessage = null; ws.onopen = null;
      try { ws.close(); } catch { /* already closed */ }
    }
    this.sockets = [];
  }

  private setState(state: FeedState, message: string | null): void {
    this.status = { ...this.status, state, message };
    this.emit();
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }
}

interface TradeEvent { e?: string; a: number; E: number; T: number; p: string; q: string; m: boolean }

const toTrade = (t: TradeEvent): Trade => ({ id: t.a, t: t.T, p: Number(t.p), q: Number(t.q), sell: t.m });

const feeds = new Map<string, LiveFeed>();

/** The shared feed of a market (created on first use). */
export function liveFeed(binanceSymbol: string, tick: number): LiveFeed {
  let f = feeds.get(binanceSymbol);
  if (!f) {
    f = new LiveFeed(binanceSymbol, tick);
    feeds.set(binanceSymbol, f);
  }
  return f;
}
