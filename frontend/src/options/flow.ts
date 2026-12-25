/**
 * Trades of options: the last 24 hours, and live (D-144). The exchange says who started each trade, so the buying and selling
 * here is observed. What it makes the firms on the other side do is an ESTIMATE: that they hedge every trade at once.
 */
import type { FeedDeps } from "../live/feed";
import { paidInCoin, parseName } from "./chain";
import { HEDGE, owned, sum, type Measure, type Open } from "./exposure";
import { deribit, OPTIONS_WS } from "./feed";

export const MINUTE = 60_000, DAY_MS = 86_400_000;
/** One trade as Deribit reports it. */
export interface RawTrade { trade_id: string; timestamp: number; instrument_name: string; price: number; index_price: number; direction: "buy" | "sell"; amount: number; iv: number; block_trade_id?: string }
export interface OptionTrade {
  id: string; time: number; name: string; strike: number; call: boolean; expiry: number;
  /** The side that started the trade. */
  buy: boolean;
  coins: number;
  /** Dollars paid for the options. */
  premium: number;
  index: number; iv: number;
  /** Agreed privately and then reported. */
  block: boolean;
}
export function readTrade(coin: string, t: RawTrade): OptionTrade | null {
  const p = parseName(t.instrument_name);
  // As in the chain: BTC and ETH only with the options paid in the coin, which are by far the larger family.
  if (!p || p.coin !== coin || t.instrument_name.includes("_USDC") === paidInCoin(coin) || !(t.amount > 0) || !(t.index_price > 0)) return null;
  return { id: t.trade_id, time: t.timestamp, name: t.instrument_name, strike: p.strike, call: p.kind === "call", expiry: p.expiry, buy: t.direction === "buy", coins: t.amount,
    premium: t.price * t.amount * (paidInCoin(coin) ? t.index_price : 1), index: t.index_price, iv: t.iv / 100, block: !!t.block_trade_id };
}

/** Position of the first trade not before `time`. */
export function since(trades: readonly OptionTrade[], time: number): number {
  let a = 0, b = trades.length;
  while (a < b) { const m = (a + b) >> 1; if (trades[m]!.time < time) a = m + 1; else b = m; }
  return a;
}

export interface Pressure { callsBought: number; callsSold: number; putsBought: number; putsSold: number; trades: number; /** 0 to 100: share of the premium that gains when the price rises. Null without trades. */ score: number | null }
/** Who paid for what between two moments. Calls bought and puts sold gain when the price rises, the other two when it falls. */
export function pressure(trades: readonly OptionTrade[], from: number, to = Infinity): Pressure {
  const p: Pressure = { callsBought: 0, callsSold: 0, putsBought: 0, putsSold: 0, trades: 0, score: null };
  for (let k = since(trades, from); k < trades.length && trades[k]!.time < to; k++) {
    const t = trades[k]!;
    p[t.call ? (t.buy ? "callsBought" : "callsSold") : t.buy ? "putsBought" : "putsSold"] += t.premium;
    p.trades += 1;
  }
  const up = p.callsBought + p.putsSold, all = up + p.callsSold + p.putsBought;
  if (all > 0) p.score = 100 * up / all;
  return p;
}
export type Lean = "rising" | "falling" | "none";
export const leanOf = (p: Pressure): Lean => (p.score === null || (p.score > 40 && p.score < 60) ? "none" : p.score >= 60 ? "rising" : "falling");

export interface DriftPoint { time: number; calls: number; puts: number; price: number; /** Estimate: worth of the coins that the other side had to buy for these trades. */ hedge: number }
/** Premium bought minus premium sold, added up over time in steps, separately for calls and puts. `time` in seconds, at the end of each step. */
export function drift(trades: readonly OptionTrade[], from: number, to: number, step: number): DriftPoint[] {
  const out: DriftPoint[] = [];
  let k = since(trades, from), calls = 0, puts = 0, hedge = 0, price = trades[k]?.index ?? 0;
  for (let end = Math.ceil(from / step) * step + step; end - step < to; end += step) {
    for (; k < trades.length && trades[k]!.time < end; k++) { const t = trades[k]!, v = t.buy ? t.premium : -t.premium; if (t.call) calls += v; else puts += v; hedge += (t.buy ? 1 : -1) * owned("delta", asOpen(t), t.index, t.time); price = t.index; }
    out.push({ time: Math.min(end, to) / 1000, calls, puts, price, hedge });
  }
  return out;
}

const asOpen = (t: OptionTrade): Open => ({ strike: t.strike, call: t.call, iv: t.iv, expiry: t.expiry, open: t.coins });
/** What the firms on the other side of these trades have now, in dollars and with the signs of `effect`: they sold what was bought, and bought what was sold. */
export const traded = (m: Measure, trades: readonly OptionTrade[], from: number, price: number, now: number): number => {
  let v = 0;
  for (let k = since(trades, from); k < trades.length; k++) { const t = trades[k]!; v += (t.buy ? -1 : 1) * owned(m, asOpen(t), price, now); }
  return HEDGE[m] * v;
};

/** The price at a moment, from a list of [ms, price], oldest first; null if the list has none from the two minutes before it. */
export function priceAt(list: readonly (readonly [number, number])[], time: number): number | null {
  let best: readonly [number, number] | null = null;
  for (const p of list) { if (p[0] > time) break; best = p; }
  return best && time - best[0] <= 2 * MINUTE ? best[1] : null;
}

export interface Hedging { trades: number; move: number; time: number; total: number }
/**
 * Dollars of the coin that hedging firms had to buy (plus) or sell (minus) between `from` and `now`: for the new trades, for the
 * move of the price, and because time passed. Everything they do cancels a change of their own delta.
 */
export function hedging(trades: readonly OptionTrade[], book: readonly Open[], before: number, price: number, from: number, now: number): Hedging {
  let news = 0;
  for (let k = since(trades, from); k < trades.length; k++) { const t = trades[k]!; news += (t.buy ? 1 : -1) * owned("delta", asOpen(t), t.index, t.time); }
  const gamma = sum("gamma", book, (before + price) / 2, now), move = 0 - gamma * (price / before - 1) * 100, time = sum("charm", book, price, now) * (now - from) / DAY_MS;
  return { trades: news, move, time, total: news + move + time };
}

const PAGE = 1000, KEEP = DAY_MS + 10 * MINUTE, GRACE = 20_000, SILENT_MS = 90_000, OVERLAP = 5000;
type Message = { id?: number; params?: { channel: string; data: RawTrade[] } };

/** The option trades of one coin: the past day, newest hours first, then live. */
export class TradeFeed {
  /** Oldest first. */
  trades: OptionTrade[] = [];
  error: string | null = null;
  lastMessage = 0;
  /** Between these two moments nothing is missing. */
  private first = Infinity;
  private until = 0;
  /** The exchange has confirmed that it sends every new trade; and what happened before that is loaded too. */
  private line = false;
  private whole = false;
  private seen = new Set<string>();
  private listeners = new Set<() => void>();
  private ws: WebSocket | null = null;
  private on = false;
  private gen = 0;
  private retries = 0;
  private misses = 0;
  private fillTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private beat: ReturnType<typeof setInterval> | null = null;

  constructor(readonly coin: string, private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: globalThis.fetch.bind(globalThis), now: () => Date.now() }) {}
  private get currency(): string { return paidInCoin(this.coin) ? this.coin : "USDC"; }

  /** How far back trades are loaded: as far as the greediest screen asked. */
  private reach = 0;
  subscribe(fn: () => void, reach = DAY_MS): () => void {
    this.listeners.add(fn);
    const more = reach > this.reach;
    if (more) this.reach = reach;
    if (this.stopTimer) { clearTimeout(this.stopTimer); this.stopTimer = null; }
    if (!this.on) { this.on = true; this.connect(); void this.fill(); } else if (more) void this.fill();
    return () => { this.listeners.delete(fn); if (!this.listeners.size && !this.stopTimer) this.stopTimer = setTimeout(() => this.stop(), GRACE); };
  }
  silent(): boolean { return this.d.now() - this.lastMessage > SILENT_MS; }
  /** From this moment on nothing is missing. Infinity while that is not certain: at the start, and after a break until it is filled. */
  get from(): number { return this.d.now() - this.until > SILENT_MS ? Infinity : this.first; }
  /** True once everything asked for is loaded. */
  get complete(): boolean { return this.from <= this.d.now() - this.reach + MINUTE; }

  /** Loads what is missing: what came since the last certain moment, then backwards as far as a screen asked. */
  private async fill(): Promise<void> {
    if (this.fillTimer) { clearTimeout(this.fillTimer); this.fillTimer = null; }
    const gen = ++this.gen, now = this.d.now(), start = now - this.reach, line = this.line;
    // After more than a day nothing of what is here is of use.
    if (this.until < now - DAY_MS) { this.first = Infinity; this.whole = false; }
    try {
      if (this.first < Infinity && !this.whole) {
        await this.load(this.until - OVERLAP, now, gen);
        if (gen !== this.gen) return;
        this.until = now;
        this.whole = line && this.line;
        this.tell();
      }
      for (let end = Math.min(this.first, now), hours = 1; end > start; hours = Math.min(6, hours * 2)) {
        const begin = Math.max(start, end - hours * 60 * MINUTE);
        await this.load(begin, end, gen);
        if (gen !== this.gen) return;
        if (this.first === Infinity) { this.until = now; this.whole = line && this.line; }
        this.first = end = begin;
        this.tell();
      }
      this.error = null;
      this.misses = 0;
    } catch (e) {
      if (gen !== this.gen) return;
      this.error = e instanceof Error ? e.message : String(e);
      // What is loaded stays; the next try goes on from there.
      if (this.on) this.fillTimer = setTimeout(() => void this.fill(), Math.min(10 * MINUTE, 15_000 * 2 ** this.misses++));
    }
    this.tell();
  }
  private async load(from: number, to: number, gen: number): Promise<void> {
    for (let at = Math.floor(from); gen === this.gen;) {
      const r = await deribit<{ trades: RawTrade[]; has_more: boolean }>(`get_last_trades_by_currency_and_time?currency=${this.currency}&kind=option&start_timestamp=${at}&end_timestamp=${Math.ceil(to)}&count=${PAGE}&sorting=asc`, this.d.fetch), last = r.trades[r.trades.length - 1]?.timestamp;
      if (gen !== this.gen) return;
      this.add(r.trades);
      if (!r.has_more || last === undefined) return;
      at = Math.max(last, at + 1);
    }
  }
  private add(raw: readonly RawTrade[]): void {
    const fresh = raw.flatMap((r) => { if (this.seen.has(r.trade_id)) return []; const t = readTrade(this.coin, r); if (!t) return []; this.seen.add(t.id); return [t]; });
    if (!fresh.length) return;
    const last = this.trades[this.trades.length - 1]?.time ?? -Infinity, sorted = fresh.every((t, k) => t.time >= (k ? fresh[k - 1]!.time : last));
    this.trades = sorted ? [...this.trades, ...fresh] : [...this.trades, ...fresh].sort((a, b) => a.time - b.time);
    const cut = since(this.trades, this.d.now() - KEEP);
    if (cut > 200) { for (const t of this.trades.slice(0, cut)) this.seen.delete(t.id); this.trades = this.trades.slice(cut); this.first = Math.max(this.first, this.d.now() - KEEP); }
  }
  private tell(): void { for (const fn of this.listeners) fn(); }

  private connect(): void {
    let ws: WebSocket;
    try { ws = new this.d.WebSocket(OPTIONS_WS); } catch { this.retry(); return; }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.lastMessage = this.d.now();
      ws.send(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "public/subscribe", params: { channels: [`trades.option.${this.currency}.100ms`] } }));
      // Minutes without any trade are normal: a question about the time shows that the line is alive. Without an answer it is replaced.
      this.beat ??= setInterval(() => {
        if (this.ws?.readyState !== 1) return;
        if (this.silent()) { this.hangUp(); this.retry(); } else this.ws.send(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "public/get_time", params: {} }));
      }, 30_000);
    };
    ws.onmessage = (m) => { if (this.ws === ws) this.onMessage(String(m.data)); };
    ws.onclose = () => { if (this.ws === ws) { this.ws = null; this.retry(); } };
  }
  onMessage(raw: string): void {
    const m = JSON.parse(raw) as Message;
    this.lastMessage = this.d.now();
    // Every trade comes by itself from now on; what happened just before is asked for.
    if (m.id === 1) { this.line = true; this.retries = 0; void this.fill(); return; }
    if (this.whole) this.until = this.lastMessage;
    if (!m.params?.channel.startsWith("trades.")) return;
    this.add(m.params.data);
    this.tell();
  }
  private retry(): void {
    this.line = this.whole = false;
    if (this.retryTimer || !this.on) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (!this.on) return;
      this.connect();
      // As long as there is no line, the trades are asked for about once a minute.
      if (!this.fillTimer && this.d.now() - this.until > MINUTE) void this.fill();
    }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }
  private hangUp(): void {
    const ws = this.ws;
    this.ws = null;
    if (ws) { ws.onmessage = null; ws.onclose = null; try { ws.close(); } catch { /* already closed */ } }
  }
  private stop(): void {
    this.on = this.line = this.whole = false;
    this.gen += 1; this.stopTimer = null; this.reach = this.misses = this.retries = 0;
    if (this.fillTimer) clearTimeout(this.fillTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    if (this.beat) clearInterval(this.beat);
    this.retryTimer = this.fillTimer = this.beat = null;
    this.hangUp();
  }
}
const feeds = new Map<string, TradeFeed>();
export function tradeFeed(coin: string): TradeFeed {
  let f = feeds.get(coin);
  if (!f) { f = new TradeFeed(coin); feeds.set(coin, f); }
  return f;
}
