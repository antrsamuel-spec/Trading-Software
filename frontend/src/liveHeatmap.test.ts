import { describe, expect, it } from "vitest";

import { cleanLive } from "./chart/layouts";
import { buildLut, heatLevel, niceStep, quantile, rangeQty } from "./chart/liveHeatmap";
import { LiveFeed, type FeedDeps } from "./live/feed";
import { COARSE_MS, COLUMN_MS, FINE_KEEP_MS, HALF_ROWS, HeatStore, mergeColumns, niceRow } from "./live/heatStore";
import { LocalBook, type DepthEvent } from "./live/orderBook";

const ev = (U: number, u: number, pu: number, b: [string, string][] = [], a: [string, string][] = [], E = 1000): DepthEvent =>
  ({ E, U, u, pu, b, a });

describe("local order book (Binance futures sync rules)", () => {
  it("buffers until the snapshot, drops older events and replays the rest", () => {
    const book = new LocalBook();
    expect(book.onEvent(ev(90, 95, 89, [["100", "9"]]))).toBe("buffered");   // older than the snapshot
    expect(book.onEvent(ev(96, 105, 95, [["100", "2"]]))).toBe("buffered");  // straddles lastUpdateId 100
    expect(book.onEvent(ev(106, 110, 105, [], [["101", "0"]]))).toBe("buffered");
    expect(book.applySnapshot({ lastUpdateId: 100, bids: [["100", "1"], ["99", "3"]], asks: [["101", "4"], ["102", "5"]] })).toBe(true);
    expect(book.bids.get(100)).toBe(2);
    expect(book.asks.has(101)).toBe(false);
    expect(book.bestAsk()).toBe(102);
    expect(book.bestBid()).toBe(100);
    expect(book.lastU).toBe(110);
  });

  it("reports a gap when pu does not continue the chain", () => {
    const book = new LocalBook();
    book.onEvent(ev(1, 10, 0));
    book.applySnapshot({ lastUpdateId: 5, bids: [["10", "1"]], asks: [["11", "1"]] });
    expect(book.onEvent(ev(11, 12, 10))).toBe("applied");
    expect(book.onEvent(ev(14, 15, 13))).toBe("gap");
    expect(book.synced).toBe(false);
  });

  it("a snapshot newer than every buffered event: the next live event must straddle it (not continue the chain)", () => {
    const book = new LocalBook();
    book.onEvent(ev(80, 90, 79));
    expect(book.applySnapshot({ lastUpdateId: 100, bids: [["10", "1"]], asks: [["11", "1"]] })).toBe(true);
    expect(book.onEvent(ev(91, 95, 90))).toBe("stale");
    // pu (95) is not the snapshot id (100), but the event covers it: it applies, and the chain continues from it.
    expect(book.onEvent(ev(96, 104, 95, [["10", "5"]]))).toBe("applied");
    expect(book.bids.get(10)).toBe(5);
    expect(book.onEvent(ev(105, 108, 104))).toBe("applied");
    const late = new LocalBook();
    late.onEvent(ev(80, 90, 79));
    late.applySnapshot({ lastUpdateId: 100, bids: [], asks: [] });
    expect(late.onEvent(ev(102, 104, 101))).toBe("gap"); // updates 101 were missed
  });

  it("refuses a snapshot the buffered events do not straddle", () => {
    const book = new LocalBook();
    book.onEvent(ev(200, 210, 199));
    expect(book.applySnapshot({ lastUpdateId: 100, bids: [], asks: [] })).toBe(false);
    expect(book.synced).toBe(false);
  });
});

describe("heatmap recording", () => {
  it("chooses rows of about 0.002 % of the price on a nice scale, at least one tick", () => {
    expect(niceRow(58000, 0.1)).toBe(2);
    expect(niceRow(1621, 0.01)).toBe(0.05);
    expect(niceRow(0.5, 0.0001)).toBe(0.0001);
  });

  const synced = () => {
    const book = new LocalBook();
    book.onEvent(ev(1, 1, 0));
    book.applySnapshot({ lastUpdateId: 1, bids: [["99", "2"], ["98.5", "1"]], asks: [["101", "3"]] });
    return book;
  };

  it("closes one column per half second with the book grouped into rows, and the trades of that half second", () => {
    const store = new HeatStore(1);
    const book = synced();
    store.tick(10_000, book, 90, 110);
    store.addTrade(100, 0.5, false, 10_100);
    store.addTrade(99, 0.25, true, 10_200);
    expect(store.tick(10_500, book, 90, 110)).toBe(1);
    const c = store.columns[0]!;
    expect(c.t).toBe(10_000);
    expect(c.dt).toBe(COLUMN_MS);
    expect(c.qty.length).toBe(2 * HALF_ROWS + 1);
    expect(rangeQty(c, 98, 98)).toBe(1); // 98.5 falls in the row [98, 99)
    expect(rangeQty(c, 99, 99)).toBe(2);
    expect(rangeQty(c, 101, 101)).toBe(3);
    expect([c.bid, c.ask, c.buy, c.sell]).toEqual([99, 101, 0.5, 0.25]);
  });

  it("does not invent columns after a long pause", () => {
    const store = new HeatStore(1);
    const book = synced();
    store.tick(10_000, book, 90, 110);
    store.tick(10_500, book, 90, 110);
    store.tick(60_000, book, 90, 110);
    expect(store.columns.length).toBe(2);
    expect(store.find(30_000)).toBe(-1);
  });

  it("merges columns older than 15 minutes into 5-second averages", () => {
    const store = new HeatStore(1);
    const book = synced();
    for (let t = COARSE_MS; t <= 3 * COARSE_MS; t += COLUMN_MS) store.tick(t, book, 90, 110);
    expect(store.columns.length).toBe(20);
    store.compact(3 * COARSE_MS + FINE_KEEP_MS);
    expect(store.columns.map((c) => [c.t, c.dt])).toEqual([[COARSE_MS, COARSE_MS], [2 * COARSE_MS, COARSE_MS]]);
    expect(store.find(COARSE_MS + 10)).toBeGreaterThanOrEqual(0);
  });

  it("averages merged rows (a row missing from one column counts as zero)", () => {
    const a = { t: 0, dt: 500, lo: 10, qty: new Float32Array([2, 4]), bid: 1, ask: 2, coverLo: 0, coverHi: 100, buy: 1, sell: 0, buyPx: 10, sellPx: 0 };
    const b = { ...a, t: 500, lo: 11, qty: new Float32Array([6, 8]), buy: 0, sell: 2, buyPx: 0, sellPx: 20 };
    const m = mergeColumns([a, b], 0, 5000);
    expect(m.lo).toBe(10);
    expect([...m.qty]).toEqual([1, 5, 4]);
    expect([m.buy, m.sell, m.buyPx + m.sellPx]).toEqual([1, 2, 30]);
  });
});

describe("live feed", () => {
  it("starts from a snapshot after the first stream event and records columns", async () => {
    const sockets: { url: string; onmessage?: (m: { data: string }) => void }[] = [];
    class FakeWS { onmessage: ((m: { data: string }) => void) | null = null; onopen = null; onclose = null; onerror = null;
      constructor(readonly url: string) { sockets.push(this as never); } close() { /* nothing */ } }
    let now = 1_000_000;
    const deps: FeedDeps = {
      WebSocket: FakeWS as never,
      fetch: (async () => ({ ok: true, json: async () => ({ lastUpdateId: 50, bids: [["99", "1"], ["90", "1"]], asks: [["101", "2"], ["110", "1"]] }) })) as never,
      now: () => now,
    };
    const feed = new LiveFeed("BTCUSDT", 0.1, deps);
    feed.subscribe(() => { /* redraw */ });
    expect(sockets.map((s) => s.url)).toEqual([
      "wss://fstream.binance.com/public/stream?streams=btcusdt@depth@100ms/btcusdt@depth5@500ms",
      "wss://fstream.binance.com/market/stream?streams=btcusdt@aggTrade/btcusdt@markPrice@1s",
    ]);
    feed.onDepth(JSON.stringify({ stream: "btcusdt@depth@100ms", data: ev(45, 55, 44, [["99", "3"]], [], now) }));
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    expect(feed.status.state).toBe("live");
    expect(feed.book.bids.get(99)).toBe(3);
    expect([feed.coverLo, feed.coverHi]).toEqual([90, 110]);
    now += 2000;
    feed.onDepth(JSON.stringify({ data: ev(56, 60, 55, [], [], now) }));
    now += 2000;
    feed.onTrade(JSON.stringify({ data: { a: 1, E: now, T: now - 100, p: "100", q: "0.5", m: false } }));
    feed.onDepth(JSON.stringify({ data: ev(61, 65, 60, [], [], now) }));
    expect(feed.store!.columns.length).toBeGreaterThan(0);
    feed.stop();
    expect(feed.status.state).toBe("stopped");
  });
});

describe("drawing helpers", () => {
  it("colour ramp, scaling and steps", () => {
    const lut = buildLut(["#000000", "#ffffff"], 3);
    expect([...lut]).toEqual([0, 0, 0, 128, 128, 128, 255, 255, 255]);
    expect(quantile([0, 1, 2, 3, 4], 0.5)).toBe(3);
    expect(heatLevel(0, 10)).toBe(0);
    expect(heatLevel(20, 10)).toBe(1);
    expect(heatLevel(5, 10)).toBeCloseTo(0.5 ** 0.8);
    expect(niceStep(0.3)).toBe(0.5);
    expect(niceStep(7)).toBe(10);
  });

  it("stored live settings are clamped", () => {
    expect(cleanLive({ contrast: 99, group: 3, trades: "x" })).toEqual({ contrast: 20, group: 1, trades: true });
    expect(cleanLive({ contrast: 0.5, group: 10, trades: false })).toEqual({ contrast: 0.5, group: 10, trades: false });
  });
});
