import { beforeEach, describe, expect, it, vi } from "vitest";

import { along, placeNames, ticksOf } from "./components/XYChart";
import { project } from "./chart/relief";
import { atmFor, atmVol, buildChain, chanceAbove, expectedMove, expiryLabel, expiryTime, parseName, skewOf, strikeAtDelta, totals, usual, volAt, type Chain, type Expiry, type Summary } from "./options/chain";
import { OptionFeed } from "./options/feed";
import { bands, expectedAndCame, realised } from "./options/history";
import { build, legGreeks, outcome, profit, quoteOf, readLegs, STRUCTURES, sumGreeks, writeLegs, type Leg, type Quote } from "./options/legs";
import { greeks, impliedVol, ncdf, price, YEAR_MS } from "./options/pricing";
import { addPositions, betaOf, cleanPositions, EPISODES, everyDay, exposure, gainOf, moveOf, positions, profitOf, replay, resetPositions, valueAtRisk, volFor, type Held, type Past } from "./options/risk";
import type { Candle } from "./terminal/compare";
import { daysLeft } from "./terminal/optionParts";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };

describe("option prices (D-127)", () => {
  it("has an exact normal distribution", () => {
    for (const [x, v] of [[0, 0.5], [1, 0.8413447460685428], [-1.96, 0.024997895148220435], [3, 0.9986501019683699], [-8, 6.220960574271819e-16], [40, 1]] as const) expect(ncdf(x) / v, String(x)).toBeCloseTo(1, 7);
  });
  // Deribit's own answers of 16 December 2026 (public/ticker): price, volatility, future and Greeks of three options.
  // `off` is what its rounding of price (4 decimals of a coin) and volatility can explain.
  it.each([
    { name: "BTC-29JAN27-42000-C", at: 1797437037040, forward: 42669.48, vol: 0.739, mark: 0.109 * 42669.48, off: 3, delta: 0.57522, vega: 57.82691, theta: -48.93834 },
    { name: "BTC-25DEC26-38000-P", at: 1797437037040, forward: 42677.23, vol: 0.989, mark: 0.0184 * 42677.23, off: 3, delta: -0.20102, vega: 18.46435, theta: -105.3904 },
    { name: "SOL_USDC-25DEC26-80-C", at: 1797437037827, forward: 53.6159, vol: 1.0623, mark: 0.0255, off: 0.0002, delta: 0.00906, vega: 0.00202, theta: -0.01238 },
  ])("agrees with the exchange on $name", ({ name, at, forward, vol, mark, off, delta, vega, theta }) => {
    const p = parseName(name)!, g = greeks(p.kind, forward, p.strike, vol, (p.expiry - at) / YEAR_MS);
    expect(Math.abs(g.price - mark)).toBeLessThan(off);
    expect(Math.abs(g.delta - delta)).toBeLessThan(0.0004);
    expect(Math.abs(g.vega / vega - 1)).toBeLessThan(0.004);
    expect(Math.abs(g.theta / theta - 1)).toBeLessThan(0.004);
  });
  it("keeps put-call parity, and its Greeks are the slopes of the price", () => {
    const [f, k, v, t] = [100, 112, 0.7, 0.3], c = greeks("call", f, k, v, t), p = greeks("put", f, k, v, t), h = 1e-3;
    expect(c.price - p.price).toBeCloseTo(f - k, 10);
    expect((price("call", f + h, k, v, t) - price("call", f - h, k, v, t)) / (2 * h)).toBeCloseTo(c.delta, 6);
    expect((greeks("call", f + h, k, v, t).delta - greeks("call", f - h, k, v, t).delta) / (2 * h)).toBeCloseTo(c.gamma, 6);
    expect((price("put", f, k, v + h, t) - price("put", f, k, v - h, t)) / (2 * h) / 100).toBeCloseTo(p.vega, 6);
    expect((price("put", f, k, v, t - h) - price("put", f, k, v, t)) / h / 365).toBeCloseTo(p.theta, 3);
  });
  it("is worth its inner value at the end, and finds the volatility of a price", () => {
    expect([price("call", 110, 100, 0.5, 0), price("put", 110, 100, 0.5, 0), greeks("put", 90, 100, 0.5, 0).delta]).toEqual([10, 0, -1]);
    expect(impliedVol("put", price("put", 100, 80, 0.83, 0.2), 100, 80, 0.2)).toBeCloseTo(0.83, 6);
    expect([impliedVol("call", 9, 110, 100, 0.2), impliedVol("call", 111, 110, 100, 0.2)]).toEqual([null, null]);
  });
});

const NOW = Date.UTC(2026, 11, 16, 8);
const smile = (k: number, f: number) => 70 + 60 * Math.abs(Math.log(k / f)) - 20 * Math.log(k / f);
const row = (name: string, iv: number, extra: Partial<Summary> = {}): Summary => ({ instrument_name: name, bid_price: 0.01, ask_price: 0.02, mark_iv: iv, mark_price: 0, open_interest: 10, volume: 1, underlying_price: 100, estimated_delivery_price: 100, creation_timestamp: NOW, ...extra });
const RATES = [["25DEC26", 100], ["15JAN27", 101], ["26MAR27", 103]] as const;
const ROWS = RATES.flatMap(([d, f]) => [60, 70, 80, 90, 95, 100, 105, 110, 120, 130, 150].flatMap((k) => ["C", "P"].map((s) => row(`BTC-${d}-${k}-${s}`, smile(k, f), { underlying_price: f }))));
const chain = (): Chain => buildChain("BTC", ROWS, NOW)!;

describe("option chain", () => {
  it("reads names, also with decimals, and refuses the rest", () => {
    expect(parseName("XRP_USDC-25DEC26-1d95-P")).toEqual({ coin: "XRP", label: "25DEC26", expiry: Date.UTC(2026, 11, 25, 8), strike: 1.95, kind: "put" });
    expect([parseName("BTC-PERPETUAL"), parseName("BTC-31FEB27-1-C"), expiryTime("1JAN27"), expiryLabel(Date.UTC(2027, 0, 1, 8))]).toEqual([null, null, Date.UTC(2027, 0, 1, 8), "1JAN27"]);
  });
  it("turns prices paid in the coin into dollars and leaves the second family out", () => {
    const c = buildChain("BTC", [...ROWS, row("BTC_USDC-25DEC26-100-C", 50)], NOW)!, o = c.expiries[0]!.calls.get(100)!;
    expect([c.expiries.length, o.bid, o.ask, o.iv]).toEqual([3, 1, 2, 0.7]);
    const s = buildChain("SOL", [row("SOL_USDC-25DEC26-100-C", 50, { bid_price: 3, ask_price: null })], NOW)!;
    expect([s.expiries[0]!.calls.get(100)!.bid, s.expiries[0]!.calls.get(100)!.ask]).toEqual([3, null]);
  });
  it("takes newer volatilities and moves the futures with the index", () => {
    const c = buildChain("BTC", ROWS, NOW, { iv: new Map([["BTC-25DEC26-100-C", 0.9]]), quotes: new Map(), index: 110 })!;
    expect([c.index, c.expiries[1]!.forward, c.expiries[0]!.calls.get(100)!.iv]).toEqual([110, 101 * 1.1, 0.9]);
  });
  it("leaves out options that have ended", () => { expect(buildChain("BTC", ROWS, Date.UTC(2026, 11, 25, 8))!.expiries.map((e) => e.label)).toEqual(["15JAN27", "26MAR27"]); });
  it("reads volatility between strikes and beyond them, and finds strikes by delta", () => {
    const e = chain().expiries[0]!;
    expect(volAt(e, 90)).toBeCloseTo(smile(90, 100) / 100, 12);
    expect([volAt(e, 20), volAt(e, 999)]).toEqual([volAt(e, 60), volAt(e, 150)]);
    const between = volAt(e, 92);
    expect(between > volAt(e, 95) && between < volAt(e, 90)).toBe(true);
    const k = strikeAtDelta(e, 0.25)!;
    expect(greeks("call", e.forward, k, volAt(e, k), e.years).delta).toBeCloseTo(0.25, 2);
    expect(k).toBeGreaterThan(100);
    const s = skewOf(e);
    expect(s.tilt!).toBeLessThan(0);
    expect(s.wings!).toBeGreaterThan(0);
  });
  it("interpolates the volatility of a length through the variance, and not beyond the expiries", () => {
    const c = chain(), [a, b] = [c.expiries[0]!, c.expiries[1]!], t = (a.years + b.years) / 2;
    expect(atmFor(c, t)! ** 2 * t).toBeCloseTo((atmVol(a) ** 2 * a.years + atmVol(b) ** 2 * b.years) / 2, 10);
    expect([atmFor(c, 3), atmFor(c, 1 / 365)]).toEqual([null, null]);
  });
  it("gives chances that fall with the strike, about the formula's without a smile", () => {
    const flat = buildChain("BTC", ROWS.map((r) => ({ ...r, mark_iv: 70 })), NOW)!.expiries[1]!, root = 0.7 * Math.sqrt(flat.years);
    expect(chanceAbove(flat, 110)).toBeCloseTo(ncdf(Math.log(flat.forward / 110) / root - root / 2), 4);
    const e = chain().expiries[1]!, v = [60, 80, 100, 120, 150].map((k) => chanceAbove(e, k));
    expect(v.every((x, k) => x >= 0 && x <= 1 && (!k || x < v[k - 1]!))).toBe(true);
    expect([chanceAbove(e, 0), totals(e).puts, Number(expectedMove(flat).toFixed(4))]).toEqual([1, 110, Number((0.7 * Math.sqrt(flat.years)).toFixed(4))]);
  });
});

describe("positions of several options", () => {
  const price0 = (l: Leg, q: Quote) => legGreeks(l, q).price;
  const made = (id: string) => { const c = chain(), legs = build(id, c), quotes = legs.map((l) => quoteOf(l, c, 100, NOW)!); return { c, legs, quotes, out: outcome(legs, quotes, c)! }; };
  it("reads and writes legs as text", () => {
    const text = "29JAN27 +45000C -2x50000C@62.5 26MAR27 +0.5x40000P=1200 +PERP=43000", { legs, bad } = readLegs(text);
    expect(bad).toEqual([]);
    expect(legs[1]).toEqual({ kind: "call", qty: -2, strike: 50000, expiry: Date.UTC(2027, 0, 29, 8), vol: 0.625 });
    expect(legs[3]).toEqual({ kind: "perp", qty: 1, strike: 0, expiry: 0, entry: 43000 });
    expect(writeLegs(legs)).toBe(text);
    expect(readLegs("+45000C 29JAN27 0x3P 5Q 45000c").bad).toEqual(["+45000C", "0X3P", "5Q"]);
    expect(readLegs(writeLegs([{ kind: "put", qty: 1, strike: 1.95, expiry: Date.UTC(2026, 11, 25, 8) }])).legs[0]!.strike).toBe(1.95);
  });
  it("builds every structure from listed strikes", () => {
    for (const s of STRUCTURES) {
      const { c, legs } = made(s.id);
      expect(legs.length, s.id).toBeGreaterThan(0);
      for (const l of legs) if (l.kind !== "perp") expect(c.expiries.find((e) => e.time === l.expiry)!.strikes, s.id).toContain(l.strike);
      expect(readLegs(writeLegs(legs)).legs, s.id).toEqual(legs);
    }
    expect(usual(chain()).label).toBe("15JAN27");
  });
  it("knows gain, loss and break-even of simple ones exactly", () => {
    const call = made("CALL"), paid = price0(call.legs[0]!, call.quotes[0]!);
    expect([call.out.most, call.out.least]).toEqual([Infinity, expect.closeTo(-paid, 6)]);
    expect(call.out.even).toEqual([expect.closeTo(100 + paid, 5)]);
    const spread = made("CALLSPREAD"), [a, b] = spread.legs as [Leg, Leg], cost = price0(a, spread.quotes[0]!) - price0(b, spread.quotes[1]!);
    expect([spread.out.least, spread.out.most]).toEqual([expect.closeTo(-cost, 6), expect.closeTo(b.strike - a.strike - cost, 6)]);
    const both = made("STRADDLE"), sum = both.legs.reduce((x, l, i) => x + price0(l, both.quotes[i]!), 0);
    expect(both.out.even).toEqual([expect.closeTo(100 - sum, 5), expect.closeTo(100 + sum, 5)]);
    expect(made("COVEREDCALL").out.most).toBeLessThan(100);
  });
  it("finds losses without a limit, and break-evens beyond the last strike", () => {
    const c = chain(), short: Leg[] = [{ kind: "call", qty: -1, strike: 100, expiry: c.expiries[0]!.time }], q = short.map((l) => quoteOf(l, c, 100, NOW)!), o = outcome(short, q, c)!;
    expect([o.least, o.most]).toEqual([-Infinity, expect.closeTo(price0(short[0]!, q[0]!), 6)]);
    const far: Leg[] = [{ kind: "call", qty: 1, strike: 100, expiry: c.expiries[0]!.time, entry: 900 }];
    expect(outcome(far, far.map((l) => quoteOf(l, c, 100, NOW)!), c)!.even).toEqual([expect.closeTo(1000, 4)]);
  });
  it("the chances of gain of both sides of a trade add up to one", () => {
    const { c, legs, quotes, out } = made("CONDOR"), other = legs.map((l) => ({ ...l, qty: -l.qty }));
    expect(out.even.length).toBe(2);
    expect(out.chance! + outcome(other, quotes, c)!.chance!).toBeCloseTo(1, 6);
    expect(out.chance!).toBeGreaterThan(0.4);
  });
  it("the chance of a straddle counts both sides", () => {
    const flat = buildChain("BTC", ROWS.map((r) => ({ ...r, mark_iv: 70, underlying_price: 42_800, estimated_delivery_price: 42_800, instrument_name: r.instrument_name.replace(/-(\d+)-([CP])$/, (_, k: string, s: string) => `-${Number(k) * 428}-${s}`) })), NOW)!;
    const legs = build("STRADDLE", flat), q = legs.map((l) => quoteOf(l, flat, 42_800, NOW)!), o = outcome(legs, q, flat)!, root = 0.7 * Math.sqrt(q[0]!.years), above = (k: number) => ncdf(Math.log(q[0]!.forward / k) / root - root / 2);
    expect(o.chance!).toBeCloseTo(1 - above(o.even[0]!) + above(o.even[1]!), 3);
    expect(o.chance!).toBeGreaterThan(0.35);
  });
  it("costs nothing without a change, and time passes against the buyer", () => {
    const { legs, quotes } = made("STRADDLE");
    expect(profit(legs, quotes, { price: 0, vol: 0, days: 0 })).toBe(0);
    expect(profit(legs, quotes, { price: 0, vol: 0, days: 5 })).toBeLessThan(0);
    expect(profit(legs, quotes, { price: 0, vol: 0.1, days: 0 })).toBeCloseTo(sumGreeks(legs, quotes).vega * 10, 0);
    const cal = made("CALENDAR");
    expect(cal.legs.map((l) => l.qty)).toEqual([-1, 1]);
    expect(cal.out.chance).toBe(null);
    expect(cal.out.even.length).toBe(2);
  });
});

describe("the live feed", () => {
  it("joins the overview and the stream, follows quotes, and says when it is silent", async () => {
    vi.useFakeTimers({ now: NOW });
    const sent: { method: string; params: { channels: string[] } }[] = [];
    class FakeWS { static last: FakeWS; readyState = 1; onopen: (() => void) | null = null; onmessage: ((m: { data: string }) => void) | null = null; onclose: (() => void) | null = null; constructor(readonly url: string) { FakeWS.last = this; } send(t: string) { sent.push(JSON.parse(t)); } close() {} }
    const f = new OptionFeed("BTC", { WebSocket: FakeWS as never, fetch: (async () => ({ ok: true, status: 200, json: async () => ({ result: ROWS }) })) as never, now: () => Date.now() });
    const off = f.subscribe(() => {});
    f.watch("a", ["BTC-25DEC26-100-C"]);
    await vi.advanceTimersByTimeAsync(10);
    FakeWS.last.onopen!();
    expect(sent.flatMap((s) => s.params.channels)).toContain("quote.BTC-25DEC26-100-C");
    expect(f.silent()).toBe(true);
    const say = (channel: string, data: unknown) => FakeWS.last.onmessage!({ data: JSON.stringify({ params: { channel, data } }) });
    say("markprice.options.btc_usd", [{ instrument_name: "BTC-25DEC26-100-C", iv: 0.8 }]);
    say("deribit_price_index.btc_usd", { price: 102 });
    say("quote.BTC-25DEC26-100-C", { instrument_name: "BTC-25DEC26-100-C", best_bid_price: 0.05, best_ask_price: 0 });
    const o = f.chain()!.expiries[0]!.calls.get(100)!;
    expect([f.chain()!.index, o.iv, Number(o.bid!.toFixed(6)), o.ask, f.silent()]).toEqual([102, 0.8, 5.1, null, false]);
    f.watch("a", []);
    expect(sent[sent.length - 1]).toMatchObject({ method: "public/unsubscribe", params: { channels: ["quote.BTC-25DEC26-100-C"] } });
    expect(f.chain()!.expiries[0]!.calls.get(100)!.bid).toBeCloseTo(0.01 * 102, 6);
    off();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(f.chain()).toBe(null);
    vi.useRealTimers();
  });
});

const DAY = 86_400, START = Date.UTC(2021, 4, 1) / 1000;
const candles = (close: number[], from = START): Candle[] => close.map((c, k) => ({ time: from + k * DAY, open: c, high: c, low: c, close: c }));

describe("past volatility", () => {
  it("measures finished days only and places each value on its last day", () => {
    const up = Array.from({ length: 41 }, (_, k) => 100 * (k % 2 ? 1.02 : 1)), r = realised(candles([...up, 500]), 30);
    expect([r.length, r[0]!.time, r[r.length - 1]!.time]).toEqual([11, START + 30 * DAY, START + 40 * DAY]);
    expect(r[0]!.value).toBeCloseTo(Math.log(1.02) * Math.sqrt(30 / 29) * Math.sqrt(365) * 100, 6);
  });
  it("ranks today against the past", () => {
    const calm = Array.from({ length: 80 }, (_, k) => 100 + (k % 2)), wild = Array.from({ length: 10 }, (_, k) => 100 + (k % 2) * 20), b = bands(candles([...calm, ...wild, 100]), [10], 0)[0]!;
    expect(b.now).toBeCloseTo(b.high, 8);
    expect(b.rank).toBeGreaterThan(0.95);
    expect(b.low).toBeLessThan(b.middle + 1e-9);
  });
  it("compares what was expected with the 30 days after it", () => {
    const d = candles(Array.from({ length: 140 }, (_, k) => 100 * (k % 2 ? 1.02 : 1))), came = realised(d, 30)[0]!.value;
    const g = expectedAndCame(d.map((c) => ({ time: c.time, value: came + 5 })), d, 0)!;
    expect([g.average, g.share]).toEqual([expect.closeTo(5, 6), 1]);
    expect(g.days).toBe(d.length - 1 - 30);
  });
});

describe("stress tests", () => {
  beforeEach(() => { bag.clear(); resetPositions(); });
  const perp = (coin: string, qty: number, entry: number, now: number): Held => ({ p: { id: coin, coin, kind: "perp", qty, strike: 0, expiry: 0, entry }, q: { forward: now, vol: 0, years: 0, listed: true } });
  const put: Held = { p: { id: "o", coin: "BTC", kind: "put", qty: 2, strike: 100, expiry: NOW, entry: 5 }, q: { forward: 100, vol: 0.7, years: 0.1, listed: true } };
  it("keeps positions and refuses nonsense", () => {
    expect(addPositions([{ coin: "BTC", kind: "perp", qty: -0.5, strike: 0, expiry: 0, entry: 43000 }])).toBe(true);
    resetPositions();
    expect(positions()).toMatchObject([{ coin: "BTC", qty: -0.5, entry: 43000 }]);
    const ok = positions()[0]!;
    expect(cleanPositions([ok, ok, { ...ok, id: "b", qty: 0 }, { ...ok, id: "c", entry: "1" }, { ...ok, id: "d", kind: "call" }, null, 7])).toEqual([ok]);
    expect(addPositions(Array.from({ length: 40 }, () => ({ coin: "BTC", kind: "perp" as const, qty: 1, strike: 0, expiry: 0, entry: 1 })))).toBe(false);
  });
  it("values perpetuals by their move and options again with the formula", () => {
    const h = perp("ETH", -2, 110, 100);
    expect([profitOf(h), gainOf(h, { price: 0.1, vol: 0.3, days: 4 }), exposure(h)]).toEqual([20, expect.closeTo(-20, 9), { delta: -2, gamma: -0, vega: -0, theta: -0, size: -200 }]);
    expect(gainOf(put, { price: -0.2, vol: 0.2, days: 0 })).toBeCloseTo(2 * (price("put", 80, 100, 0.9, 0.1) - price("put", 100, 100, 0.7, 0.1)), 10);
    const small = exposure(put), up = gainOf(put, { price: 0.01, vol: 0, days: 0 });
    expect(up).toBeCloseTo(small.delta + small.gamma / 2, 2);
  });
  it("moves the volatility of long options less", () => { expect([volFor(0.2, 10 / 365), volFor(0.2, 120 / 365)]).toEqual([0.2, expect.closeTo(0.1, 10)]); });

  const days = 30, btc = candles(Array.from({ length: days }, (_, k) => (k >= 18 ? 80 : 100)));
  const past: Past = { daily: new Map([["BTC", btc]]), vol: new Map([["BTC", [{ time: START + 15 * DAY, value: 90 }, { time: START + 18 * DAY, value: 130 }]]]) };
  it("replays an episode with the coin's own move and the change of volatility", () => {
    const e = EPISODES.find((x) => x.id === "may21")!;
    expect(moveOf("BTC", e, past)).toEqual({ price: expect.closeTo(-0.2, 10), guessed: false });
    const r = replay([perp("BTC", 1, 100, 100), put], past).find((x) => x.episode.id === "may21")!;
    expect(r.gain).toBeCloseTo(-20 + 2 * (price("put", 80, 100, 0.7 + volFor(0.4, 0.1), 0.1) - price("put", 100, 100, 0.7, 0.1)), 8);
    expect([r.vol, r.guessed, r.missing]).toEqual([expect.closeTo(0.4, 10), false, false]);
    expect(replay([perp("NEW", 1, 1, 1)], past).every((x) => x.missing)).toBe(true);
  });
  it("estimates the move of a coin that did not exist yet from Bitcoin's", () => {
    const wave = Array.from({ length: 40 }, (_, k) => 100 * Math.exp(0.02 * Math.sin(k * 2))), late = START + 100 * DAY, all = [...btc, ...candles(wave, late)];
    const young: Past = { ...past, daily: new Map([["BTC", all], ["NEW", candles(wave.map((v) => (v / 100) ** 2), late)]]) };
    expect(betaOf("NEW", young)).toBeCloseTo(2, 1);
    const m = moveOf("NEW", EPISODES.find((x) => x.id === "may21")!, young)!;
    expect([m.guessed, Number(m.price.toFixed(2))]).toEqual([true, -0.4]);
  });
  it("every episode has an end after its start and a name of its own", () => {
    expect(EPISODES.every((e) => e.from < e.to)).toBe(true);
    expect(new Set(EPISODES.map((e) => e.id)).size).toBe(EPISODES.length);
  });
  it("puts today's positions through every day and reads the tail", () => {
    const close = [100]; for (let k = 1; k <= 100; k++) close.push(close[k - 1]! * (1 + (k <= 5 ? -k / 100 : 0.001)));
    const d = everyDay([perp("BTC", 1, 100, 100)], { daily: new Map([["BTC", candles([...close, 1])]]), vol: new Map() }, 365)!;
    expect(d.days).toBe(100);
    expect(valueAtRisk(d, 0.95)).toEqual({ loss: expect.closeTo(1, 8), beyond: expect.closeTo(3, 8) });
    expect(valueAtRisk(d, 0.99).loss).toBeCloseTo(5, 8);
    expect(everyDay([perp("XX", 1, 1, 1)], past, 365)).toBe(null);
  });
});

describe("charts over numbers", () => {
  it("have round steps and read lines between their points", () => {
    expect(ticksOf(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(ticksOf(-1300, 2600, 5)).toEqual([-1000, 0, 1000, 2000]);
    expect([along([{ x: 0, y: 0 }, { x: 10, y: 5 }], 4), along([{ x: 0, y: 0 }, { x: 10, y: 5 }], 11), along([{ x: 1, y: 2 }], 0)]).toEqual([2, null, null]);
  });
  it("keeps the names of two lines that stand close together", () => {
    const how = (...at: [string, number][]) => placeNames(at.map(([name, x]) => ({ name, at: x }))).map((n) => n.anchor);
    expect(how(["price", 100], ["zero gamma", 300])).toEqual(["middle", "middle"]);
    expect(how(["price", 200], ["zero gamma", 203])).toEqual(["end", "start"]);
    expect(how(["price", 200], ["price", 200])).toEqual(["end", "start"]);
    // The line stands right of the first name, but its own name would begin under it.
    expect(how(["price", 200], ["zero gamma", 230])).toEqual(["middle", "start"]);
    // No room at the left edge, and none for a third name.
    expect(how(["price", 10], ["zero gamma", 60])).toEqual(["start", "start"]);
    expect(how(["price", 200], ["zero gamma", 203], ["break-even", 210], ["now", 400])).toEqual(["end", "start", null, "middle"]);
  });
  it("counts the last hour before an expiry in minutes", () => {
    const left = (hours: number) => daysLeft({ years: hours / 8760 } as Expiry);
    expect([left(0.2), left(0), left(1.2), left(23), left(36), left(24 * 30)]).toEqual(["12 min", "0 min", "1 h", "23 h", "1.5 days", "30 days"]);
  });
  it("draw higher values higher and turn around the middle", () => {
    const flat = { turn: 0, tilt: 0 };
    expect(project(0.2, 0, 0.5, flat).y).toBeLessThan(project(0.2, 0, 0, flat).y);
    expect(project(0.5, 0, 0, { turn: Math.PI, tilt: 0.4 }).x).toBeCloseTo(-0.5, 10);
  });
});
