import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildChain, type Summary } from "./options/chain";
import { effect, openOf, owned, type Open } from "./options/exposure";
import { DAY_MS, drift, hedging, leanOf, MINUTE, pressure, priceAt, readTrade, since, traded, TradeFeed, type OptionTrade, type RawTrade } from "./options/flow";
import { bookAt, books, due, HOUR, kept, markOf, marks, offer, openNear, pack, recordedDays, STEP, toggleKept, unpack, useStore, type Book, type Store } from "./options/record";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };

const NOW = Date.UTC(2026, 11, 25, 12), EXPIRY = Date.UTC(2027, 0, 29, 8);
const raw = (id: number, minutesAgo: number, name: string, direction: "buy" | "sell", amount = 1, price = 0.01): RawTrade =>
  ({ trade_id: String(id), timestamp: NOW - minutesAgo * MINUTE, instrument_name: name, price, index_price: 50_000, direction, amount, iv: 60 });
const [CALL, PUT] = ["BTC-29JAN27-52000-C", "BTC-29JAN27-46000-P"];
const list = (...r: RawTrade[]): OptionTrade[] => r.map((x) => readTrade("BTC", x)!);

describe("trades of options (D-144)", () => {
  it("reads a trade in dollars and leaves other families out", () => {
    expect(readTrade("BTC", raw(1, 0, CALL, "buy", 2, 0.03))).toMatchObject({ strike: 52_000, call: true, buy: true, coins: 2, premium: 3000, iv: 0.6, expiry: EXPIRY, block: false });
    expect([readTrade("BTC", raw(1, 0, "BTC_USDC-29JAN27-52000-C", "buy")), readTrade("ETH", raw(1, 0, CALL, "buy")), readTrade("BTC", raw(1, 0, "BTC-PERPETUAL", "buy"))]).toEqual([null, null, null]);
    expect(readTrade("SOL", { ...raw(1, 0, "SOL_USDC-29JAN27-120-P", "sell", 10, 4), index_price: 110 })!.premium).toBe(40);
  });
  it("weighs who paid: bought calls and sold puts gain when the price rises", () => {
    const t = list(raw(1, 50, CALL, "buy", 9), raw(2, 20, CALL, "buy", 3), raw(3, 10, PUT, "buy", 1), raw(4, 5, PUT, "sell", 2), raw(5, 1, CALL, "sell", 4)), p = pressure(t, NOW - 30 * MINUTE);
    expect(p).toEqual({ callsBought: 1500, callsSold: 2000, putsBought: 500, putsSold: 1000, trades: 4, score: 50 });
    expect([leanOf(p), leanOf(pressure(t, NOW - 60 * MINUTE)), leanOf(pressure(t, NOW - 2 * MINUTE)), pressure(t, NOW + 1).score]).toEqual(["none", "rising", "falling", null]);
    expect([since(t, 0), since(t, NOW - 10 * MINUTE), since(t, NOW)]).toEqual([0, 2, 5]);
  });
  it("adds premium up over time, calls and puts apart", () => {
    const d = drift(list(raw(1, 9, CALL, "buy", 2), raw(2, 4, CALL, "sell", 1), raw(3, 3, PUT, "buy", 1)), NOW - 10 * MINUTE, NOW, 5 * MINUTE);
    expect(d.map((x) => [x.time * 1000 - NOW, x.calls, x.puts])).toEqual([[-5 * MINUTE, 1000, 0], [0, 500, 500]]);
  });
  it("gives the firms the other side of every trade", () => {
    const t = list(raw(1, 60, CALL, "buy", 5), raw(2, 30, PUT, "sell", 3)), o = (k: number): Open => ({ strike: t[k]!.strike, call: t[k]!.call, iv: 0.6, expiry: EXPIRY, open: t[k]!.coins });
    expect(traded("gamma", t, 0, 50_000, NOW)).toBeCloseTo(-owned("gamma", o(0), 50_000, NOW) + owned("gamma", o(1), 50_000, NOW), 6);
    // Firms sold calls: they are short the coin through them, so they hold coins against it.
    expect(traded("delta", t.slice(0, 1), 0, 50_000, NOW)).toBeGreaterThan(0);
    // The assumption for open options is the opposite: calls owned, puts sold.
    expect([effect("delta", o(0), 50_000, NOW) < 0, effect("delta", o(1), 50_000, NOW) < 0, effect("gamma", o(1), 50_000, NOW) < 0]).toEqual([true, true, true]);
  });
  it("estimates what hedging bought and sold", () => {
    const calls = list(raw(1, 10, CALL, "buy", 5)), puts = list(raw(2, 10, PUT, "buy", 5)), book: Open[] = [{ strike: 50_000, call: true, iv: 0.6, expiry: EXPIRY, open: 100 }];
    // Bought calls make the firms buy the coin, bought puts make them sell it.
    expect(hedging(calls, [], 50_000, 50_000, NOW - 30 * MINUTE, NOW)).toMatchObject({ move: 0, time: 0 });
    expect([hedging(calls, [], 50_000, 50_000, NOW - 30 * MINUTE, NOW).trades > 0, hedging(puts, [], 50_000, 50_000, NOW - 30 * MINUTE, NOW).trades < 0]).toEqual([true, true]);
    // Owning calls: they sell into a rise and buy into a fall, by gamma times the move.
    const up = hedging([], book, 50_000, 50_500, NOW - 30 * MINUTE, NOW), down = hedging([], book, 50_500, 50_000, NOW - 30 * MINUTE, NOW), g = effect("gamma", book[0]!, 50_250, NOW);
    expect(up.move).toBeCloseTo(-g, 6);
    expect(down.move).toBeGreaterThan(0);
  });
});

class FakeWS { static last: FakeWS; static made = 0; static answers = true; onopen: (() => void) | null = null; onmessage: ((m: { data: string }) => void) | null = null; onclose: (() => void) | null = null; readyState = 0; sent: string[] = [];
  constructor() { FakeWS.last = this; FakeWS.made += 1; } send(s: string) { this.sent.push(s); if (FakeWS.answers && s.includes("get_time")) this.say({ id: 2, result: 1 }); } close() { this.onclose?.(); }
  /** The line stands, and the exchange confirms what was asked for. */
  confirm() { this.readyState = 1; this.onopen!(); this.say({ id: 1, result: ["trades.option.BTC.100ms"] }); }
  say(m: unknown) { this.onmessage!({ data: JSON.stringify(m) }); }
  trades(...data: RawTrade[]) { this.say({ params: { channel: "trades.option.BTC.100ms", data } }); } }
/** An exchange with these trades, 300 to a page. */
function exchange(all: RawTrade[]) {
  const x = { all, asked: [] as [number, number][], down: false, calls: 0 };
  const fetch = (async (u: string) => {
    x.calls += 1;
    if (x.down) throw new TypeError("Failed to fetch");
    const q = new URL(u).searchParams, a = Number(q.get("start_timestamp")), b = Number(q.get("end_timestamp")), hit = x.all.filter((t) => t.timestamp >= a && t.timestamp <= b && t.timestamp <= Date.now());
    x.asked.push([a, b]);
    return { ok: true, status: 200, json: async () => ({ result: { trades: hit.slice(0, 300), has_more: hit.length > 300 } }) };
  }) as never;
  return { x, feed: new TradeFeed("BTC", { WebSocket: FakeWS as never, fetch, now: () => Date.now() }) };
}
/** One trade a minute, from a day before NOW to `after` minutes after it. */
const everyMinute = (after = 0): RawTrade[] => Array.from({ length: 1440 + after }, (_, k) => raw(k, 1439 - k, k % 2 ? CALL : PUT, "buy"));
const rising = (f: TradeFeed) => f.trades.every((t, k, a) => !k || t.time >= a[k - 1]!.time);

describe("the feed of option trades", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); FakeWS.made = 0; FakeWS.answers = true; });
  afterEach(() => { vi.useRealTimers(); });
  it("loads the past day newest first, adds live trades once, and fills a gap after a break", async () => {
    const { x, feed: f } = exchange(everyMinute()), off = f.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(50);
    expect([f.trades.length, f.complete, rising(f)]).toEqual([1440, true, true]);
    expect(x.asked[0]).toEqual([NOW - HOUR, NOW]);
    // Between the first answer and the confirmation of the line a trade happens: it is asked for.
    x.all.push(raw(9000, 0, CALL, "buy"));
    FakeWS.last.confirm();
    expect(FakeWS.last.sent[0]).toContain("trades.option.BTC.100ms");
    await vi.advanceTimersByTimeAsync(50);
    expect(f.trades.length).toBe(1441);
    const live = raw(9001, -1, CALL, "sell");
    FakeWS.last.trades(live);
    FakeWS.last.trades(live);
    expect([f.trades.length, f.silent()]).toEqual([1442, false]);
    // The line breaks; meanwhile one trade happens; after the new connection it is there.
    FakeWS.last.close();
    x.all.push(live, raw(9002, -2, PUT, "buy"));
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    FakeWS.last.confirm();
    await vi.advanceTimersByTimeAsync(50);
    expect([f.trades[f.trades.length - 1]!.id, f.complete]).toEqual(["9002", true]);
    off();
    await vi.advanceTimersByTimeAsync(30_000);
  });
  it("asks again by itself after a failure, and goes on from what it already has", async () => {
    const { x, feed: f } = exchange(everyMinute()), first = f.subscribe(() => { if (x.calls === 2) x.down = true; }); // two parts arrive, then the line is gone
    await vi.advanceTimersByTimeAsync(50);
    expect([f.error !== null, f.complete, f.trades.length]).toEqual([true, false, 181]);
    FakeWS.last.confirm(); // also fails: the next try comes after 30 seconds
    await vi.advanceTimersByTimeAsync(10_000);
    expect([x.calls, f.trades.length, f.from <= NOW - 3 * HOUR + 1000]).toEqual([4, 181, true]);
    x.down = false;
    await vi.advanceTimersByTimeAsync(61_000);
    expect([f.error, f.complete, f.trades.length]).toEqual([null, true, 1440]);
    first();
    await vi.advanceTimersByTimeAsync(30_000);
    const after = x.calls;
    await vi.advanceTimersByTimeAsync(3_600_000);
    expect(x.calls).toBe(after);
  });
  it("leaves no hole when somebody comes back after hours and then wants the whole day", async () => {
    const { feed: f } = exchange(everyMinute(180)), off = f.subscribe(() => {}, HOUR);
    await vi.advanceTimersByTimeAsync(50);
    FakeWS.last.confirm();
    await vi.advanceTimersByTimeAsync(50);
    expect([f.trades.length, f.complete]).toEqual([61, true]);
    off();
    await vi.advanceTimersByTimeAsync(3 * HOUR);
    // Nothing is claimed before the hours in between are there.
    expect(f.from).toBe(Infinity);
    const hour = f.subscribe(() => {}, HOUR);
    await vi.advanceTimersByTimeAsync(50);
    expect([f.trades.length, f.complete]).toEqual([241, true]);
    const day = f.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(50);
    expect([f.complete, rising(f), since(f.trades, Date.now() - DAY_MS), f.trades.length]).toEqual([true, true, 0, 1440]);
    hour(); day();
    await vi.advanceTimersByTimeAsync(30_000);
  });
  it("fills the hole of a break also when new trades arrive before the missing ones", async () => {
    const { x, feed: f } = exchange(everyMinute(30)), off = f.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(50);
    FakeWS.last.confirm();
    await vi.advanceTimersByTimeAsync(50);
    x.down = true;
    FakeWS.last.close();
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    FakeWS.last.confirm();
    FakeWS.last.trades(raw(1449, -10, CALL, "buy"));
    expect([f.trades.length, f.from]).toEqual([1441, Infinity]);
    x.down = false;
    await vi.advanceTimersByTimeAsync(11 * MINUTE);
    expect(f.trades.filter((t) => t.time > NOW && t.time <= NOW + 10 * MINUTE).length).toBe(10);
    expect([f.error, f.complete]).toEqual([null, true]);
    off();
    await vi.advanceTimersByTimeAsync(30_000);
  });
  it("asks about once a minute while there is no line", async () => {
    const { x, feed: f } = exchange(everyMinute(30)), off = f.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(50);
    const before = x.calls;
    // Every new line breaks at once.
    for (let k = 0; k < 600; k++) { FakeWS.last.onclose?.(); await vi.advanceTimersByTimeAsync(1000); }
    expect([f.complete, f.trades.length >= 1448, f.silent()]).toEqual([true, true, true]);
    expect(x.calls - before).toBeGreaterThan(5);
    expect(x.calls - before).toBeLessThan(12);
    off();
    await vi.advanceTimersByTimeAsync(30_000);
  });
  it("replaces a line that no longer answers", async () => {
    const { x, feed: f } = exchange(everyMinute(30)), off = f.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(50);
    FakeWS.last.confirm();
    await vi.advanceTimersByTimeAsync(31_000);
    expect(FakeWS.last.sent[1]).toContain("get_time");
    expect(FakeWS.made).toBe(1);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    expect([FakeWS.made, f.complete]).toEqual([1, true]);
    FakeWS.answers = false;
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    expect(FakeWS.made).toBe(2);
    FakeWS.last.confirm();
    await vi.advanceTimersByTimeAsync(50);
    // What happened since the last sign of life, five and a half minutes after NOW: minutes 6, 7 and 8.
    expect([f.complete, f.trades.filter((t) => t.time > NOW).map((t) => (t.time - NOW) / MINUTE)]).toEqual([true, [6, 7, 8]]);
    expect(x.calls).toBeLessThan(20);
    off();
    await vi.advanceTimersByTimeAsync(30_000);
  });
  it("reads a price at a moment from a list, and not from an old one", () => {
    const list: [number, number][] = [[NOW - 10 * MINUTE, 1], [NOW - 9 * MINUTE, 2], [NOW - 5 * MINUTE, 3]];
    expect([priceAt(list, NOW - 9 * MINUTE), priceAt(list, NOW - 8 * MINUTE), priceAt(list, NOW), priceAt(list, NOW - 11 * MINUTE), priceAt([], NOW)]).toEqual([2, 2, null, null, null]);
  });
});

class Memory implements Store {
  kinds = { books: new Map<string, { coin: string; time: number }>(), marks: new Map<string, { coin: string; time: number }>() };
  private of(kind: "books" | "marks", coin: string) { return [...this.kinds[kind].values()].filter((v) => v.coin === coin).sort((a, b) => a.time - b.time); }
  async has(kind: "books" | "marks", coin: string, from: number, to: number) { return this.of(kind, coin).some((v) => v.time >= from && v.time <= to); }
  async put(kind: "books" | "marks", v: { coin: string; time: number }) { this.kinds[kind].set(`${v.coin}:${v.time}`, v); }
  async range<T>(kind: "books" | "marks", coin: string, from: number, to: number) { return this.of(kind, coin).filter((v) => v.time >= from && v.time <= to) as T[]; }
  async times(kind: "books" | "marks", coin: string) { return this.of(kind, coin).map((v) => v.time); }
  async dropBefore(kind: "books" | "marks", coin: string, time: number) { for (const [k, v] of this.kinds[kind]) if (v.coin === coin && v.time <= time) this.kinds[kind].delete(k); }
}
const row = (name: string, extra: Partial<Summary> = {}): Summary => ({ instrument_name: name, bid_price: 0.01, ask_price: 0.02, mark_iv: 60, mark_price: 0, open_interest: 10, volume: 1, underlying_price: 50_000, estimated_delivery_price: 50_000, creation_timestamp: NOW, ...extra });
const ROWS = [30_000, 44_000, 48_000, 50_000, 52_000, 56_000, 90_000].flatMap((k) => [row(`BTC-29JAN27-${k}-C`), row(`BTC-29JAN27-${k}-P`, { open_interest: k === 44_000 ? 80 : 5 })]);

describe("the record of the options", () => {
  let memory: Memory;
  beforeEach(() => { memory = new Memory(); useStore(memory); bag.clear(); });
  const chain = (time: number) => buildChain("BTC", ROWS.map((r) => ({ ...r, creation_timestamp: time })), time)!;
  it("packs a book and gives it back, without options far from the price", () => {
    const c = chain(NOW), b: Book = { time: NOW, price: 50_000, options: openOf(c) }, back = unpack(pack("BTC", b));
    expect([b.options.length, back.options.length]).toEqual([14, 12]);
    expect(back.options.find((o) => o.strike === 44_000 && !o.call)).toEqual({ strike: 44_000, call: false, iv: expect.closeTo(0.6, 6), expiry: EXPIRY, open: 80, basis: 1 });
  });
  it("writes one book an hour and one mark every five minutes, and nothing from an old chain", async () => {
    expect(due("BTC", NOW)).toBe(true);
    for (let k = 0; k < 25; k++) await offer(chain(NOW + k * MINUTE), NOW + k * MINUTE);
    expect([memory.kinds.books.size, memory.kinds.marks.size]).toEqual([1, 5]);
    expect([due("BTC", NOW + 24 * MINUTE), due("BTC", NOW + 25 * MINUTE), due("ETH", NOW)]).toEqual([false, true, true]);
    await offer(chain(NOW), NOW + 2 * HOUR);
    expect(memory.kinds.books.size).toBe(1);
    // Another tab has written this hour already.
    useStore(memory);
    await offer(chain(NOW + 30 * MINUTE), NOW + 30 * MINUTE);
    expect([memory.kinds.books.size, memory.kinds.marks.size]).toEqual([1, 6]);
    const m = (await marks("BTC", 0, NOW + HOUR))[0]!, own = markOf((await books("BTC", 0, NOW + HOUR))[0]!);
    expect(m.put).toBe(44_000);
    expect(own.total / m.total).toBeCloseTo(1, 1);
    expect(await recordedDays("BTC")).toEqual([{ day: "2026-12-25", hours: 1 }]);
  });
  it("forgets books after 45 days", async () => {
    await offer(chain(NOW), NOW);
    await offer(chain(NOW + 46 * DAY_MS / 2), NOW + 46 * DAY_MS / 2);
    expect(memory.kinds.books.size).toBe(2);
    const late = NOW + 34 * DAY_MS;
    await offer(chain(late), late);
    expect(memory.kinds.books.size).toBe(3);
  });
  it("takes the newest book before a moment, or one shortly after", () => {
    const at = (h: number): Book => ({ time: NOW + h * HOUR, price: 1, options: [] }), all = [at(0), at(1), at(8)];
    expect([-2, -0.5, 0.5, 3.9, 5, 7.5, 9].map((h) => { const b = bookAt(all, NOW + h * HOUR); return b ? (b.time - NOW) / HOUR : null; })).toEqual([null, 0, 0, 1, null, 8, 8]);
    expect(STEP).toBe(5 * MINUTE);
  });
  it("uses the nearest options that are known for a moment without a record, but none that lack what ended in between", () => {
    // Expiries are at 08:00 UTC. The options are told apart by their strike.
    const eight = Date.UTC(2026, 11, 25, 8), at = (h: number, strike: number): Book => ({ time: eight + h * HOUR, price: 1, options: [{ strike, call: true, iv: 0.5, expiry: eight, open: 1 }] });
    const now = { time: eight + 2 * HOUR, options: at(0, 99).options }, pick = (list: Book[], h: number) => openNear(list, eight + h * HOUR, now)[0]!.strike;
    // No record at all: the options of now.
    expect([pick([], -20), pick([], 1)]).toEqual([99, 99]);
    // One from shortly before the expiry counts for the day before it; after the expiry those of now are nearer.
    expect([pick([at(-1, 5)], -20), pick([at(-1, 5)], 1.5)]).toEqual([5, 99]);
    // Written down the evening before, not since: the night still has what ended in the morning.
    expect([pick([at(-14, 7)], -6), pick([at(-14, 7), at(1, 8)], -6), pick([at(-14, 7), at(1, 8)], 0.5)]).toEqual([7, 7, 8]);
    // Older than a day is too old.
    expect(pick([at(-40, 7)], -6)).toBe(99);
  });
  it("remembers which coins are recorded on every screen", () => {
    expect(kept()).toEqual([]);
    toggleKept("ETH");
    expect([kept(), bag.get("options.v1")]).toEqual([["ETH"], '{"keep":["ETH"]}']);
    toggleKept("ETH");
    expect(kept()).toEqual([]);
  });
});
