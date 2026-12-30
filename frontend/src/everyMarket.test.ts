import { beforeEach, describe, expect, it } from "vitest";

import { readPayment } from "./providers/binance";
import type { Meta, SymbolInfo } from "./api";
import { ALIASES, ASSET_TICKERS, assetOf, classOf, isCoin, isQuanto, nameOf } from "./assets";
import { placeLabels } from "./chart/labels";
import data from "./everyMarket.data.json";
import { homeEvents, homeNow, hoursFor, sessionAt, setHomes, thirdFriday, type HomeMarket } from "./homeHours";
import { allMarkets } from "./live/allMarkets";
import { payment, perShare, yearly } from "./live/oneMarket";
import { convert, convertDay, factorAt, findSplit, nearestRatio, oneScale, setSplits, splitsOf, type Kline } from "./live/splits";
import type { Candle } from "./terminal/compare";
import { busiest, forgetBusiest, listFor, readyLists } from "./terminal/lists";
import { nightsOf, nightStats, parts, sessionsBetween } from "./terminal/nights";
import { groupNamed, inGroup, sectorOf } from "./terminal/sectors";
import { basket, movesOf, ranks, rotation, strength, usualDay } from "./terminal/strength";

/** The same hours as the engine's (scripts/home_hours.py --test-data; a Python test compares them). */
const HOMES = data.homes as unknown as Record<string, HomeMarket>, US = HOMES.us_stocks!;
const info = (symbol: string, underlying = "COIN", x: Partial<SymbolInfo> = {}) => ({ symbol, base_asset: symbol, underlying, tags: [], binance_symbol: `${symbol}USDT`, home_market: null, ...x }) as unknown as SymbolInfo;

describe("when the exchange behind a contract is open (D-145)", () => {
  it("agrees with Binance's own schedule for eight markets", () => {
    const saved = data.schedule as unknown as Record<string, [number, number, string][]>;
    const names: Record<string, string> = { REGULAR: "open", PRE_MARKET: "pre", AFTER_MARKET: "after", OVERNIGHT: "night", NO_TRADING: "closed" };
    let checked = 0;
    for (const [id, sessions] of Object.entries(saved)) for (const [from, to, kind] of sessions.slice(1)) for (let t = from; t < to; t += 900) {
      const mine = homeNow(HOMES[id]!, t * 1000).state;
      // Known differences: Binance ignores the daily pause of the futures and still lists New Year's Day as open.
      const metals = id === "metals_energy", as = mine === "break" ? (metals ? "open" : "closed") : mine;
      if (metals && t >= Date.UTC(2026, 11, 31, 22) / 1000) continue;
      expect(as, `${id} ${new Date(t * 1000).toISOString()}`).toBe(names[kind]);
      checked++;
    }
    expect(checked).toBeGreaterThan(5000);
  });

  it("knows the last and the next session, and labels candles like the engine", () => {
    const friday = homeNow(US, Date.UTC(2026, 11, 25, 15));                                  // Christmas
    expect(friday).toMatchObject({ state: "closed", session: null });
    expect([new Date(friday.last.close).toISOString(), new Date(friday.next.open).toISOString()]).toEqual(["2026-12-24T18:00:00.000Z", "2026-12-28T14:30:00.000Z"]);
    setHomes(HOMES);
    const tesla = info("TSLA", "EQUITY", { home_market: "us_stocks" }), t = Date.UTC(2026, 11, 28, 14, 30) / 1000;
    expect([sessionAt(tesla, t), sessionAt(tesla, t - 60), sessionAt(info("BTC"), t)]).toEqual(["rth", "eth", "continuous"]);
    expect([hoursFor(tesla)?.id, hoursFor(info("BTC"))?.id]).toEqual(["us_stocks", "us_stocks"]);
  });

  it("puts holidays, early closes and option expiries on the calendar", () => {
    const events = homeEvents(Object.values(HOMES), Date.UTC(2026, 11, 25, 12), 120), named = (id: string) => events.find((e) => e.id === id)?.title;
    expect(named("closed-us_stocks-2027-01-01")).toBe("The US stock exchanges: closed all day (New Year's Day)");
    expect(named("closed-us_stocks-2027-01-18")).toContain("Martin Luther King");
    expect(named("closed-us_stocks-2027-03-26")).toContain("Good Friday");
    expect(events.filter((e) => e.id.startsWith("usopt-")).map((e) => [e.id.slice(6), e.importance])).toEqual([["2027-01-15", 1], ["2027-02-19", 1], ["2027-03-19", 2], ["2027-04-16", 1]]);
    expect(thirdFriday(2026, 5, new Set(["2026-06-19"]))).toBe("2026-06-18");                 // Juneteenth on the third Friday
    expect(events.every((e, i) => !i || e.t >= events[i - 1]!.t)).toBe(true);
  });
});

describe("share splits (D-146)", () => {
  const AT = Date.UTC(2026, 10, 20, 2, 45), MIN = 60_000, row = (t: number, step: number, p: number, v = 10): Kline => [t, String(p), String(p * 1.01), String(p * 0.99), String(p), String(v), t + step - 1, String(p * v), 5, String(v / 2), String((p * v) / 2), "0"];
  const table = [{ symbol: "SNDKUSDT", time: AT / 1000, new: 8, old: 1, found: false }];
  beforeEach(() => setSplits(table, Date.UTC(2026, 11, 25) / 1000, new Set(["SNDKUSDT", "NEWUSDT"])));

  it("converts what lies before, by the end of a candle, and keeps the money", () => {
    const rows = [row(AT - 5 * MIN, 5 * MIN, 736, 4), row(AT, 5 * MIN, 92)], out = convert("SNDKUSDT", 5 * MIN, rows);
    expect([Number(out[0]![4]), Number(out[0]![5]), out[0]![7]]).toEqual([92, 32, "2944"]);
    expect(out[1]).toBe(rows[1]);
    expect([factorAt("SNDKUSDT", AT), factorAt("SNDKUSDT", AT + 1), factorAt("TSLAUSDT", 0)]).toEqual([1 / 8, 1, 1]);
    const later = [row(AT + 60 * MIN, 5 * MIN, 90)];
    expect(convert("SNDKUSDT", 5 * MIN, later)).toBe(later);
  });

  it("finds the usual ratio of a jump", () => {
    expect([nearestRatio(91.74 / 736.99), nearestRatio(17.17 / 2.063), nearestRatio(11.732 / 1.173), nearestRatio(1.2), nearestRatio(1 / 1.75)]).toEqual([[8, 1], [1, 8], [1, 10], null, [2, 1]]);
    expect(nearestRatio(NaN)).toBeNull();
  });

  it("puts a day that holds a split together again from short candles", async () => {
    const day = Date.UTC(2026, 10, 20), DAY = 1440 * MIN, quarter = 15 * MIN;
    const ask = async () => Array.from({ length: 96 }, (_, i) => { const t = day + i * quarter; return row(t, quarter, t < AT ? 736 : 92, t < AT && t >= AT - 7 * quarter ? 0 : 10); });
    const [out] = await oneScale("SNDKUSDT", DAY, [[day, "736", "743", "88", "92", "900", day + DAY - 1, "1", 9, "4", "1", "0"]], ask);
    expect(Number(out![1])).toBeCloseTo(92);
    expect(Number(out![2])).toBeCloseTo(92.92);
    expect(Number(out![3])).toBeCloseTo(91.08);
  });

  it("recognises a split that the table does not know, once per market and day", async () => {
    const at = Date.UTC(2027, 0, 12, 2), H = 60 * MIN, hours = [row(at - 2 * H, H, 300), row(at - H, H, 300, 0), row(at, H, 100), row(at + H, H, 101)];
    let asked = 0;
    const five = async (_: string, from: number) => { asked++; return Array.from({ length: 48 }, (_u, i) => { const t = from + i * 5 * MIN; return row(t, 5 * MIN, t < at ? 300 : 100, t < at ? 0 : 5); }); };
    const out = await oneScale("NEWUSDT", H, hours, five);
    expect(out.map((r) => Number(r[4]))).toEqual([100, 100, 100, 101]);
    expect(splitsOf("NEWUSDT")).toEqual([{ symbol: "NEWUSDT", time: at / 1000, new: 3, old: 1, found: true }]);
    await oneScale("NEWUSDT", H, hours, five);
    expect(asked).toBe(1);
  });

  it("does not take a real crash for a split", async () => {
    const at = Date.UTC(2027, 0, 12, 2), H = 60 * MIN, crash = [row(at - H, H, 300, 50), row(at, H, 100, 900)];
    const out = await oneScale("NEWUSDT", H, crash, async (_, from) => Array.from({ length: 48 }, (_u, i) => row(from + i * 5 * MIN, 5 * MIN, from + i * 5 * MIN < at ? 300 : 100, 30)));
    expect(out).toBe(crash);
    expect(findSplit("X", crash)).toBeNull();
  });

  it("converts the 24-hour numbers during the day after a split", () => {
    const now = AT + 3 * 3_600_000;
    expect([convertDay("SNDKUSDT", 91, 728, now), convertDay("SNDKUSDT", 91, 90, now), convertDay("SNDKUSDT", 91, 728, AT + 25 * 3_600_000)]).toEqual([91, 90, 728]);
  });
});

describe("dividends (D-146)", () => {
  it("are told apart from funding, in dollars a share, and do not spoil the yearly rate", () => {
    const fund = (h: number, rate: string) => payment(readPayment({ fundingTime: h * 3_600_000 + 7, fundingRate: rate, markPrice: "89.32" }));
    const coke = payment(readPayment({ fundingTime: 24 * 3_600_000 + 3, fundingRate: "-0.00593361", markPrice: "89.32", rateType: "Special" }));
    expect(coke.dividend && coke.time % 60 === 0).toBe(true);
    expect(perShare(coke)).toBeCloseTo(0.53, 3);
    const all = [fund(0, "0.0001"), fund(8, "0.0001"), fund(16, "0.0001"), fund(24, "0.0001"), coke];
    expect(yearly(all)).toMatchObject({ average: 0.0001, perYear: 1095 });
  });
});

describe("nights and sessions (D-145)", () => {
  const half = (iso: string, open: number, close = open): Candle => ({ time: Date.parse(iso) / 1000, open, high: Math.max(open, close), low: Math.min(open, close), close });
  it("measures the move while closed and the session after it, with the dividend added back", () => {
    const sessions = sessionsBetween(US, Date.UTC(2026, 11, 21), Date.UTC(2026, 11, 29));
    expect(sessions.map((s) => s.day)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-28"]);      // Christmas and the weekend are left out
    const candles = [half("2026-12-21T21:00Z", 100), half("2026-12-22T14:30Z", 102), half("2026-12-22T21:00Z", 105), half("2026-12-23T14:30Z", 104.5), half("2026-12-23T21:00Z", 104.5), half("2026-12-24T14:30Z", 104.5), half("2026-12-24T18:00Z", 104.5), half("2026-12-28T14:30Z", 110), half("2026-12-28T21:00Z", 99)];
    const [a, b, , d] = nightsOf(candles, sessions, [{ time: Date.parse("2026-12-23T01:00Z") / 1000, rate: -0.004 }]);
    expect(a!.night).toBeCloseTo(0.02); expect(a!.session).toBeCloseTo(105 / 102 - 1); expect(a!.long).toBe(false);
    expect(b!.night).toBeCloseTo(104.5 / 105 - 1 + 0.004); expect(b!.paid).toBeCloseTo(0.004);
    expect(d).toMatchObject({ day: "2026-12-28", long: true });
    const lines = parts([a!, d!]);
    expect(lines.both.at(-1)!.value).toBeCloseTo((1.02 * (105 / 102) * (110 / 104.5) * 0.9 - 1) * 100, 6);
  });

  it("says how much chance alone would do", () => {
    const n = (night: number, session: number) => ({ day: "", from: 0, to: 0, night, session, long: false, paid: 0 });
    const list = Array.from({ length: 100 }, (_, i) => { const x = Math.sin(i * 12.9898) / 100; return n(x, -x / 2); }), s = nightStats(list)!;
    expect(s.link).toBeCloseTo(-1); expect(s.chance).toBeCloseTo(0.196);
    expect(s.buckets.reduce((a, b) => a + b.count, 0)).toBe(100);
    expect(s.buckets[0]!.average).toBeGreaterThan(0);
    expect(nightStats(list.slice(0, 9))).toBeNull();
  });
});

describe("who is strong (D-145)", () => {
  const DAY = 86_400, series = (f: (i: number) => number, n = 120): Candle[] => Array.from({ length: n }, (_, i) => ({ time: i * DAY, open: i ? f(i - 1) : f(0), high: f(i) * 1.01, low: f(i) * 0.99, close: f(i) }));
  const wave = (drift: number, k: number) => series((i) => 100 * Math.exp(drift * i + 0.01 * Math.sin(i * 2.1 + k)));
  it("measures a move in usual days of this market", () => {
    const m = movesOf(wave(0, 1), 110, 0.03);
    expect(m.change[0]).toBe(0.03); expect(m.change[4]).toBeNull();
    expect(m.size[2]!).toBeCloseTo(Math.log(1 + m.change[2]!) / (usualDay(wave(0, 1))! * Math.sqrt(30)));
    expect(usualDay(wave(0, 1).slice(0, 15))).toBeNull();
  });
  it("ranks with ties in the middle and orders by strength", () => {
    expect(ranks([3, 1, null, 3, 5])).toEqual([50, 0, null, 50, 100]);
    const all = [wave(0.01, 1), wave(0, 2), wave(-0.01, 3)].map((s) => movesOf(s, s.at(-1)!.close, null)), v = strength(all) as number[];
    expect(v[0]! > v[1]! && v[1]! > v[2]!).toBe(true);
  });
  it("gives every market of a basket the same weight every day", () => {
    const b = basket([series((i) => 1 + i / 100, 3), series(() => 5, 3)]);
    expect(b.map((c) => c.close)).toEqual([1, 1.005, expect.closeTo(1.005 * (1 + (1.02 / 1.01 - 1) / 2), 10)]);
  });
  it("turns: a market that begins to rise moves up first, then to the right", () => {
    const flat = [1, 2, 3, 4].map((k) => wave(0, k)), late = series((i) => 100 * Math.exp((i > 105 ? 0.01 * (i - 105) : 0) + 0.01 * Math.sin(i * 2.1 + 5)));
    const out = rotation([...flat, late, wave(0, 6).slice(0, 40)]), tail = out[4]!;
    expect(out[5]).toBeNull();
    expect(tail).toHaveLength(5);
    expect(tail.at(-1)!.y).toBeGreaterThan(1); expect(tail.at(-1)!.x).toBeGreaterThan(tail[0]!.x);
    expect(rotation(flat.slice(0, 2))).toEqual([null, null]);
  });
});

describe("names, classes and lists (D-145)", () => {
  const meta = { symbols: [info("BTC", "COIN", { tags: ["PoW", "Layer-1"] }), info("NVDA", "EQUITY", { home_market: "us_stocks" }), info("SPY", "EQUITY"), info("TSLL", "EQUITY"), info("XAU", "COMMODITY"), info("EURUSD", "FX"), info("ZZZ", "EQUITY"), info("HK0700", "HK_EQUITY")] } as unknown as Meta;
  const s = (n: string) => meta.symbols.find((x) => x.symbol === n)!;
  it("tells coins, stocks and the rest apart, also for a contract the table does not know", () => {
    expect(meta.symbols.map(classOf)).toEqual(["COINS", "STOCKS", "STOCKS", "STOCKS", "MACRO", "MACRO", "STOCKS", "STOCKS"]);
    expect(meta.symbols.map(sectorOf)).toEqual(["L1", "CHIPS", "ETF", "LEVERAGED", "METALS", "CURRENCY", "COMPANY", "SOFTWARE"]);
    expect([isCoin(s("BTC")), nameOf("NVDA"), nameOf("ZZZ"), assetOf(s("TSLL"))?.times, isQuanto(s("HK0700")), isQuanto(s("NVDA"))]).toEqual([true, "Nvidia", "ZZZ", 2, true, false]);
  });
  it("has every ticker once, and every alias leads to one of them", () => {
    expect(new Set(ASSET_TICKERS).size).toBe(ASSET_TICKERS.length);
    for (const [word, ticker] of Object.entries(ALIASES)) expect(ASSET_TICKERS.includes(ticker), `${word} → ${ticker}`).toBe(true);
  });
  it("reads group names in any form", () => {
    expect([groupNamed("stocks"), groupNamed("Semis"), groupNamed("ETFs"), groupNamed("forex"), groupNamed("whatever")]).toEqual(["STOCKS", "CHIPS", "ETF", "CURRENCY", null]);
    expect(meta.symbols.filter((x) => inGroup(x, "STOCKS"))).toHaveLength(5);
  });
  it("makes lists of the busiest markets, but an own list with the same name goes first", () => {
    const rows = allMarkets().rows; rows.clear(); forgetBusiest();
    meta.symbols.forEach((x, i) => rows.set(x.binance_symbol!, { volume: 100 - i * (x.symbol === "SPY" ? -50 : 1), change: 0, price: 1 } as never));
    expect(busiest(meta, "STOCKS", 2)).toEqual(["SPY", "NVDA"]);
    expect(listFor("chips", [], meta)).toMatchObject({ name: "Chips", coins: ["NVDA"], group: "CHIPS" });
    expect(listFor("chips", [{ name: "Chips", coins: ["BTC"] }], meta)).toEqual({ name: "Chips", coins: ["BTC"], group: null });
    expect(readyLists(meta).map((g) => g.title)).toEqual(["Coins", "Stocks and funds", "Metals, energy, currencies"]);
    rows.clear(); forgetBusiest();
  });
  it("puts names beside points without covering anything", () => {
    const room = { left: 0, right: 200, top: 0, bottom: 100 }, points = [{ id: "a", x: 100, y: 50, text: "NVDA" }, { id: "b", x: 112, y: 50, text: "TSLA" }, { id: "c", x: 196, y: 50, text: "MSFT" }];
    const out = placeLabels(points, room);
    expect(out.map((p) => p.id)).toEqual(["a", "b", "c"]);
    expect(out[0]!.anchor).not.toBe("start");                        // the other point is in the way on the right
    expect(out[2]!.anchor).not.toBe("start");                        // no room on the right
    expect(placeLabels(Array.from({ length: 40 }, (_, i) => ({ id: String(i), x: 100, y: 50, text: "LONGNAME" })), room).length).toBeLessThan(10);
  });
});
