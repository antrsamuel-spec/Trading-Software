import { describe, expect, it } from "vitest";

import { beta, countdown, exchangeEvents, fundingEvents, fundingRows, newYork, officialEvents, optionEvents, parseOption, visible } from "./calendar/events";
import { CalendarFeed } from "./calendar/live";
import { cleanScreen } from "./chart/layouts";
import { CandleFeed, continuing, type LiveBar } from "./live/candleFeed";
import { LiveFeed, type FeedDeps } from "./live/feed";
import { flow, ladder, rowIndex, TapeBars, type Trade } from "./live/tape";

const sockets: { url: string; onclose: (() => void) | null }[] = [];
class FakeWS {
  onmessage = null; onopen = null; onclose: (() => void) | null = null; onerror = null;
  constructor(readonly url: string) { sockets.push(this); }
  close() { /* nothing */ }
}
const makeDeps = (body: unknown, now: () => number): FeedDeps =>
  ({ WebSocket: FakeWS as never, fetch: (async () => ({ ok: true, status: 200, json: async () => body })) as never, now });
const settle = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)); };

describe("live candles (D-099)", () => {
  const T0 = 1_800_000_000_000;   // a whole minute
  const kline = (E: number, t: number, o: number, h: number, l: number, c: number, v: number, x = false) =>
    JSON.stringify({ data: { e: "kline", E, k: { t, o: `${o}`, h: `${h}`, l: `${l}`, c: `${c}`, v: `${v}`, x } } });
  const trade = (T: number, p: number, q = 1) => JSON.stringify({ data: { e: "aggTrade", E: T, T, p: `${p}`, q: `${q}`, a: T } });

  it("seeds missing bars, follows trades, and Binance's candle stays the authority", async () => {
    let now = T0 + 10_000;
    const seed = [[T0 - 60_000, "9", "10", "8", "9.5", "4", T0 - 1], [T0, "10", "10", "10", "10", "1", T0 + 59_999]];
    const f = new CandleFeed("BTCUSDT", "1m", makeDeps(seed, () => now));
    const off = f.subscribe(() => { /* */ });
    await settle();
    expect(f.seeded).toBe(true);
    expect(f.bars.get(T0 / 1000 - 60)!.closed).toBe(true);
    f.onMessage(kline(now, T0, 10, 11, 10, 11, 5));
    f.onMessage(trade(now + 100, 12));
    expect(f.bars.get(T0 / 1000)).toMatchObject({ high: 12, close: 12, volume: 5 });
    // A candle message older than the last trade must not move the price back...
    f.onMessage(kline(now + 50, T0, 10, 11, 10, 11, 5.5));
    expect(f.bars.get(T0 / 1000)).toMatchObject({ high: 12, close: 12, volume: 5.5 });
    // ...a newer one decides, including the final values.
    f.onMessage(kline(T0 + 60_000, T0, 10, 12, 9, 9, 8, true));
    expect(f.bars.get(T0 / 1000)).toMatchObject({ close: 9, low: 9, volume: 8, closed: true });
    f.onMessage(trade(T0 + 59_999, 50));
    expect(f.bars.get(T0 / 1000)!.close).toBe(9);
    f.onMessage(trade(T0 + 60_500, 13, 2));
    expect(f.bars.get(T0 / 1000 + 60)).toMatchObject({ open: 13, close: 13, volume: 2, closed: false });
    expect(f.silent()).toBe(false);
    now += 60_000;
    expect(f.silent()).toBe(true);
    off();
    f.stop();
  });

  it("a late REST answer never replaces a final candle from the stream (F-071)", async () => {
    const stale = [[T0, "10", "11", "10", "10.5", "4", T0 + 59_999]];
    const f = new CandleFeed("BTCUSDT", "1m", makeDeps(stale, () => T0 + 60_500));
    f.subscribe(() => { /* */ });
    f.onMessage(kline(T0 + 60_000, T0, 10, 12, 9, 9, 8, true));
    await settle();
    expect(f.seeded).toBe(true);
    expect(f.bars.get(T0 / 1000)).toMatchObject({ close: 9, volume: 8, closed: true });
    f.stop();
  });

  it("a lost connection needs a new seed before the chart continues", async () => {
    const f = new CandleFeed("ETHUSDT", "1m", makeDeps([], () => T0));
    f.subscribe(() => { /* */ });
    await settle();
    sockets[sockets.length - 1]!.onclose!();
    expect([f.state, f.seeded]).toEqual(["reconnecting", false]);
    f.stop();
  });

  it("never draws over a gap or misaligned bars", () => {
    const bar = (time: number): [number, LiveBar] => [time, { time, open: 1, high: 1, low: 1, close: 1, volume: 1, closed: true }];
    const bars = new Map([bar(120), bar(180), bar(240)]);
    expect(continuing(bars, 120, 60).map((b) => b.time)).toEqual([120, 180, 240]);
    expect(continuing(bars, 60, 60).map((b) => b.time)).toEqual([120, 180, 240]);
    expect(continuing(bars, 0, 60)).toEqual([]);
    expect(continuing(bars, 130, 60)).toEqual([]);
    expect(continuing(new Map([bar(120), bar(240)]), 60, 60)).toEqual([]);
    expect(continuing(new Map([bar(60)]), 300, 60)).toEqual([]);
  });
});

describe("live screen (D-099)", () => {
  const tr = (id: number, t: number, p: number, q = 1, sell = false): Trade => ({ id, t, p, q, sell });

  it("builds seconds bars with flat bars for empty seconds", () => {
    const b = new TapeBars({ kind: "time", ms: 1000 });
    b.add(tr(1, 1000, 10)); b.add(tr(2, 1500, 12, 2, true)); b.add(tr(3, 4100, 11));
    expect(b.bars.map((x) => [x.time, x.open, x.close, x.n])).toEqual([[1, 10, 12, 2], [2, 12, 12, 0], [3, 12, 12, 0], [4, 11, 11, 1]]);
    expect([b.bars[0]!.buy, b.bars[0]!.sell]).toEqual([1, 2]);
    expect(b.takeChanged().length).toBe(4);
    expect(b.takeChanged().length).toBe(0);
    b.add(tr(4, 4200, 15));
    expect(b.takeChanged()).toMatchObject([{ time: 4, high: 15 }]);
    b.add(tr(5, 3000, 99));
    expect(b.bars.length).toBe(4);
  });

  it("builds trade-count bars with rising times even within one millisecond", () => {
    const b = new TapeBars({ kind: "ticks", n: 2 });
    for (let i = 0; i < 7; i++) b.add(tr(i, 5000, 10 + i));
    expect(b.bars.map((x) => x.n)).toEqual([2, 2, 2, 1]);
    for (let i = 1; i < b.bars.length; i++) expect(b.bars[i]!.time).toBeGreaterThan(b.bars[i - 1]!.time);
  });

  it("groups the book and the traded volume into ladder rows", () => {
    const rows = ladder(new Map([[99.9, 1], [99.6, 2], [98, 4]]), new Map([[100, 3], [100.4, 1]]), new Map([[100.2, { buy: 5, sell: 1 }]]), 0.5, rowIndex(100, 0.5), 5);
    expect(rows.map((r) => r.price)).toEqual([101, 100.5, 100, 99.5, 99]);
    expect(rows[2]).toMatchObject({ ask: 4, bought: 5, sold: 1, bid: 0 });
    expect(rows[3]).toMatchObject({ bid: 3, ask: 0 });
    expect(rowIndex(0.3, 0.1)).toBe(3);
  });

  it("sums the last minute and cleans stored settings", () => {
    expect(flow([tr(1, 0, 1), tr(2, 50_000, 1, 2), tr(3, 60_000, 1, 3, true)], 60_000, 60_000)).toEqual({ buy: 2, sell: 3, perSecond: 2 / 60 });
    expect(cleanScreen({ bars: "x", rowTicks: 3, minUsd: 10000 })).toEqual({ bars: "5s", rowTicks: 0, minUsd: 10000 });
  });

  it("keeps trades once each, puts older ones in front, and fills trades missed while disconnected", async () => {
    let body: unknown = [{ a: 1, T: 10, p: "5", q: "1", m: true }, { a: 2, T: 20, p: "6", q: "2", m: false }, { a: 3, T: 30, p: "7", q: "1", m: false }];
    const f = new LiveFeed("BTCUSDT", 0.1, { WebSocket: FakeWS as never, fetch: (async () => ({ ok: true, json: async () => body })) as never, now: () => 1000 });
    f.onTrade(JSON.stringify({ data: { a: 3, E: 30, T: 30, p: "7", q: "1", m: false } }));
    await f.seedTrades();
    expect(f.trades.map((t) => t.id)).toEqual([1, 2, 3]);
    expect([f.tradeCount, f.tradesVersion]).toEqual([3, 1]);
    expect(f.traded.get(7)).toEqual({ buy: 1, sell: 0 });
    body = [{ a: 4, T: 40, p: "8", q: "1", m: false }, { a: 5, T: 50, p: "8", q: "1", m: false }];
    f.onTrade(JSON.stringify({ data: { a: 5, E: 50, T: 50, p: "8", q: "1", m: false } }));
    await settle();
    expect(f.trades.map((t) => t.id)).toEqual([1, 2, 3, 4, 5]);
    expect(f.traded.get(8)).toEqual({ buy: 2, sell: 0 });
  });

  it("stores a trade once when it arrives while the recent trades are still being read (F-083)", async () => {
    const live = (a: number) => f.onTrade(JSON.stringify({ data: { a, E: a * 10, T: a * 10, p: "7", q: "1", m: false } }));
    const body = [1, 2, 3].map((a) => ({ a, T: a * 10, p: "7", q: "1", m: false }));
    const f: LiveFeed = new LiveFeed("BTCUSDT", 0.1, { WebSocket: FakeWS as never, now: () => 1000,
      fetch: (async () => ({ ok: true, json: async () => { live(3); return body; } })) as never });
    live(2);
    await f.seedTrades();
    expect(f.trades.map((t) => t.id)).toEqual([1, 2, 3]);
    expect([f.tradeCount, f.traded.get(7)!.buy]).toEqual([3, 3]);
  });
});

describe("calendar (D-100)", () => {
  it("converts New York times, including daylight saving", () => {
    expect(new Date(newYork("2026-12-10", "08:30")).toISOString()).toBe("2026-12-10T13:30:00.000Z");
    expect(new Date(newYork("2027-07-14", "08:30")).toISOString()).toBe("2027-07-14T12:30:00.000Z");
    expect(new Date(newYork("2027-03-17", "14:00")).toISOString()).toBe("2027-03-17T18:00:00.000Z");
  });

  it("ships unique official events on weekdays, at plausible times", () => {
    const all = officialEvents();
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length);
    expect(all.length).toBe(8 * 2 + 1 + 13 * 5 + 3 + 9 * 3);
    for (const e of all) {
      const d = new Date(e.t);
      expect([1, 2, 3, 4, 5], e.id).toContain(d.getUTCDay());
      // 08:30 or 14:00 in New York, 14:15 in Frankfurt, 12:00 in London, in UTC with or without daylight saving; 12:00 in Tokyo
      const times: Record<string, string[]> = { ecb: ["12:15", "13:15"], boe: ["11:00", "12:00"], boj: ["03:00"] };
      expect(times[e.id.split("-")[0]!] ?? ["12:30", "13:30", "18:00", "19:00"], e.id).toContain(d.toISOString().slice(11, 16));
    }
    for (let i = 1; i < all.length; i++) expect(all[i]!.t).toBeGreaterThanOrEqual(all[i - 1]!.t);
  });

  it("adds up open options per expiry", () => {
    expect(parseOption("BTC-26MAR27-40000-C")).toEqual({ t: Date.UTC(2027, 2, 26, 8), call: true });
    expect(parseOption("BTC-PERPETUAL")).toBeNull();
    const rows = [{ instrument_name: "BTC-26MAR27-40000-C", open_interest: 40_000, underlying_price: 60_000 }, { instrument_name: "BTC-26MAR27-40000-P", open_interest: 20_000, underlying_price: 60_000 }];
    const [e] = optionEvents("BTC", rows, Date.UTC(2026, 11, 2));
    expect(e).toMatchObject({ importance: 3, coins: ["BTC"], title: "BTC options expire: $3.6 billion open" });
    expect(e!.why).toContain("0.50 puts");
  });

  it("finds new and closing markets of every kind", () => {
    const now = Date.UTC(2026, 11, 2), day = 86_400_000, end = Date.UTC(2100, 11, 25);
    const s = (symbol: string, x: object) => ({ symbol, baseAsset: symbol.replace("USDT", ""), quoteAsset: "USDT", contractType: "PERPETUAL", status: "TRADING", underlyingType: "COIN", onboardDate: now - 99 * day, deliveryDate: end, ...x });
    const out = exchangeEvents([s("AUSDT", {}), s("BUSDT", { onboardDate: now + day, status: "PENDING_TRADING" }), s("CUSDT", { deliveryDate: now + day }),
      s("AAPLUSDT", { onboardDate: now + day, underlyingType: "EQUITY", contractType: "TRADIFI_PERPETUAL" }), s("DUSDT", { onboardDate: now + day, underlyingType: "INDEX" }), s("BTCUSDT_261225", { contractType: "CURRENT_QUARTER", deliveryDate: now + 23 * day })], now);
    expect(out.map((e) => [e.kind, e.coins])).toEqual([["listing", ["B"]], ["delisting", ["C"]], ["listing", ["AAPL"]], ["futures", ["BTC_261225"]]]);
    expect(out[2]).toMatchObject({ title: "Apple (AAPL): new contract on Binance", importance: 1 });
  });

  it("groups funding by payment time, largest rate first", () => {
    const rows = fundingRows([{ symbol: "AUSDT", lastFundingRate: "0.0001", nextFundingTime: 500 }, { symbol: "BUSDT", lastFundingRate: "-0.002", nextFundingTime: 500 },
      { symbol: "XUSDT", lastFundingRate: "0.5", nextFundingTime: 500 }], new Map([["AUSDT", "A"], ["BUSDT", "B"]]));
    const [e] = fundingEvents(rows, 100);
    expect(e).toMatchObject({ coins: ["B", "A"], importance: 2, title: "Funding payment for 2 coins" });
    expect(fundingEvents(rows, 600)).toEqual([]);
  });

  it("measures how strongly a coin moves with Bitcoin", () => {
    const btc = Array.from({ length: 100 }, (_, i) => 100 * Math.exp(Math.sin(i) / 50));
    expect(beta(btc.map((p) => p ** 1.5), btc)).toBeCloseTo(1.5);
    expect(beta([1, 2], [1, 2])).toBeNull();
  });

  it("counts down and filters", () => {
    expect(countdown(2 * 86_400_000 + 3 * 3_600_000 + 15 * 60_000 + 7000)).toBe("2d 03:15:07");
    expect([countdown(-5000), countdown(-12 * 60_000)]).toEqual(["just now", "12 min ago"]);
    const now = Date.UTC(2026, 11, 2);
    const week = visible(officialEvents(), now, { minImportance: 3, kinds: null, coin: "", days: 9 });
    expect(week.map((e) => e.id)).toEqual(["jobs-2026-12-04", "fomc-2026-12-09", "cpi-2026-12-10"]);
    // Economic events can be listed for longer after they happened.
    const back = visible(officialEvents(), Date.UTC(2026, 11, 16), { minImportance: 2, kinds: null, coin: "", days: 1, past: 14 });
    expect(back.map((e) => e.id)).toEqual(["jobs-2026-12-04", "fomc-2026-12-09", "cpi-2026-12-10", "ppi-2026-12-15"]);
  });

  it("reads live prices and reports a failing part without losing the others", async () => {
    const now = Date.UTC(2026, 11, 2);
    const f = new CalendarFeed({ WebSocket: FakeWS as never, now: () => now, fetch: (async (url: string) => url.includes("deribit")
      ? { ok: false, status: 503 } : { ok: true, json: async () => url.includes("exchangeInfo") ? { symbols: [{ symbol: "BTCUSDT", baseAsset: "BTC", quoteAsset: "USDT", contractType: "PERPETUAL", status: "TRADING", underlyingType: "COIN", onboardDate: 0, deliveryDate: Date.UTC(2100, 1, 1) }] }
        : url.includes("premiumIndex") ? [{ symbol: "BTCUSDT", lastFundingRate: "0.0001", nextFundingTime: now + 1000 }] : [] }) as never });
    await f.refresh();
    expect(f.errors).toEqual({ options: "answer 503" });
    expect(f.events().map((e) => e.kind)).toEqual(["funding"]);
    f.onMessage(JSON.stringify({ data: { e: "markPriceUpdate", s: "BTCUSDT", p: "60000", r: "0.0001", T: 5 } }));
    f.onMessage(JSON.stringify({ data: { e: "24hrMiniTicker", s: "BTCUSDT", o: "50000" } }));
    expect(f.quotes.get("BTC")).toEqual({ price: 60000, open24: 50000, funding: 0.0001, nextFunding: 5 });
  });
});
