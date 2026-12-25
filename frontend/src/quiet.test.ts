/** A market nobody trades is not a dead connection (F-114): Coca-Cola at Christmas sends no trade, no quote and no 24-hour figure for minutes. */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CandleFeed, CANDLES_URL } from "./live/candleFeed";
import { LiveFeed, type FeedDeps } from "./live/feed";
import { TradeStream } from "./live/footprintLive";
import { bookTicker, type Quote } from "./live/oneMarket";
import { LocalBook } from "./live/orderBook";
import { PriceBoard, PRICES_URL } from "./live/prices";
import { resetTickerCache } from "./live/tickers24h";

class FakeWS {
  static made: FakeWS[] = [];
  onmessage: ((m: { data: string }) => void) | null = null; onopen = null; onclose = null; onerror = null;
  constructor(readonly url: string) { FakeWS.made.push(this); }
  close() { /* nothing */ }
}
const deps = (body: unknown, now: () => number): FeedDeps => ({ WebSocket: FakeWS as never, fetch: vi.fn(async () => ({ ok: true, status: 200, json: async () => body })) as never, now });
const beat = (E: number, s = "KOUSDT") => JSON.stringify({ stream: `${s.toLowerCase()}@markPrice@1s`, data: { e: "markPriceUpdate", E, s, p: "94.09" } });
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)); };
beforeEach(() => { FakeWS.made = []; resetTickerCache(); });

describe("a quiet market (F-114)", () => {
  const T = 1_800_000_000_000;
  it("the chart is live while the mark price arrives, and says so when it stops", async () => {
    let now = T + 5000, drawn = 0;
    const f = new CandleFeed("KOUSDT", "30m", deps([[T, "94", "95", "93", "94.09", "3", T + 1_799_999]], () => now));
    f.subscribe(() => { drawn++; });
    await settle();
    expect(CANDLES_URL("KOUSDT", "30m")).toContain("kousdt@markPrice@1s");
    expect(f.silent()).toBe(true);
    const before = drawn;
    for (let k = 0; k < 40; k++) { now += 1000; f.onMessage(beat(now - 80)); }
    expect(f.silent()).toBe(false);
    expect(f.delay).toBe(80);
    expect(drawn - before).toBe(1);                         // told once that it is live, not every second
    expect(f.bars.get(T / 1000)!.close).toBe(94.09);        // the mark price is not a trade
    now += 11_000;
    expect(f.silent()).toBe(true);
    f.stop();
  });

  it("the footprint is live without a trade", () => {
    let now = T, told = 0;
    const s = new TradeStream("KOUSDT", deps([], () => now));
    s.subscribe(() => { told++; }); s.start();
    expect(s.silent()).toBe(true);
    s.onMessage(beat(now)); s.onMessage(beat(now));
    expect([s.silent(), s.state, s.trades.length, told]).toEqual([false, "live", 0, 1]);
    now += 21_000;
    expect(s.silent()).toBe(true);
    s.stop();
  });

  it("the order book starts without a change, and the first change continues it", async () => {
    let now = T;
    const feed = new LiveFeed("KOUSDT", 0.01, deps({ lastUpdateId: 100, bids: [["94", "5"], ["90", "1"]], asks: [["94.1", "4"], ["99", "1"]] }, () => now));
    feed.subscribe(() => { /* */ });
    const top = JSON.stringify({ stream: "btcusdt@depth5@500ms", data: { e: "depthUpdate", s: "BTCUSDT", E: now, U: 1, u: 2, pu: 0, b: [["50000", "1"]], a: [] } });
    feed.onDepth(top); await settle();
    expect(feed.status.state).toBe("live");
    expect(feed.book.bids.has(50000)).toBe(false);          // Bitcoin's book only keeps the clock
    feed.onDepth(JSON.stringify({ stream: "kousdt@depth@100ms", data: { E: now, U: 140, u: 150, pu: 100, b: [["94", "7"]], a: [] } }));
    expect([feed.book.bids.get(94), feed.status.gaps]).toEqual([7, 0]);
    feed.onTrade(beat(now));
    expect(feed.trades).toHaveLength(0);
    // One of the two connections alone does not make the picture current.
    now += 12_000; feed.onTrade(beat(now));
    expect(now - feed.status.lastMessage).toBe(12_000);
    feed.onDepth(top);
    expect(now - feed.status.lastMessage).toBe(0);
    feed.stop();
  });

  it("a book event that does not continue the snapshot is still a gap", () => {
    const book = new LocalBook();
    book.applySnapshot({ lastUpdateId: 100, bids: [["94", "5"]], asks: [["95", "5"]] });
    expect(book.onEvent({ E: 1, U: 140, u: 150, pu: 120, b: [], a: [] })).toBe("gap");
  });

  it("the price board asks once for the last price of a market that sends none", async () => {
    vi.useFakeTimers();
    try {
      let now = T;
      const d = deps([{ symbol: "KOUSDT", lastPrice: "94.09", priceChangePercent: "0.35", quoteVolume: "480000" }], () => now), board = new PriceBoard(d);
      board.watch(["KOUSDT"]);
      expect(PRICES_URL(["KOUSDT", "BTCUSDT"]).split("/").filter((x) => x.includes("markPrice"))).toEqual(["kousdt@markPrice@1s"]);
      board.onMessage(beat(now));
      expect([board.silent(), board.quotes.size]).toEqual([false, 0]);
      await vi.advanceTimersByTimeAsync(3100);
      expect(board.quotes.get("KOUSDT")!.price).toBe(94.09);
      expect(board.quotes.get("KOUSDT")!.price / board.quotes.get("KOUSDT")!.open24h - 1).toBeCloseTo(0.0035, 6);
      board.onMessage(JSON.stringify({ data: { e: "aggTrade", s: "KOUSDT", p: "94.12", T: now } }));
      expect(board.quotes.get("KOUSDT")!.price).toBe(94.12);
      board.watch(["KOUSDT", "PEPUSDT"]); board.onMessage(JSON.stringify({ data: { e: "24hrMiniTicker", s: "PEPUSDT", c: "150", o: "149", E: now } }));
      await vi.advanceTimersByTimeAsync(3100);
      expect(d.fetch).toHaveBeenCalledTimes(1);             // everything has a price: nothing is asked
      now += 16_000;
      expect(board.silent()).toBe(true);
      board.stop();
    } finally { vi.useRealTimers(); }
  });

  it("bid and ask are there before they change, and a change wins", async () => {
    const real = { ws: globalThis.WebSocket, fetch: globalThis.fetch }, got: (Quote | null)[] = [];
    globalThis.WebSocket = FakeWS as never;
    globalThis.fetch = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ bidPrice: "94.08", bidQty: "3", askPrice: "94.10", askQty: "2", time: T }) })) as never;
    try {
      let off = bookTicker("KOUSDT", (q) => got.push(q)); await settle();
      expect(got).toEqual([{ bid: 94.08, ask: 94.1, bidSize: 3, askSize: 2, time: T }]);
      off(); got.length = 0;
      off = bookTicker("KOUSDT", (q) => got.push(q));
      FakeWS.made.at(-1)!.onmessage!({ data: JSON.stringify({ data: { b: "95", B: "1", a: "95.1", A: "1", E: T } }) }); await settle();
      expect(got.map((q) => q!.bid)).toEqual([95]);
      off();
    } finally { globalThis.WebSocket = real.ws; globalThis.fetch = real.fetch; }
  });
});
