import { beforeEach, describe, expect, it, vi } from "vitest";

import { officialEvents } from "./calendar/events";
import { COUNTRIES, findCountry, MAJOR } from "./economy/countries";
import { FIGURES, figureText, figureValues, noResult, rateText, resultOf } from "./economy/figures";
import { cross, crossChange, curveAt, dayOf, dayText, derive, joinCurves, maturity, quarterText, ratesAt, readTreasury, spread, steps, valueAt, yieldOf, type Point } from "./economy/measures";
import { bySeries, monthDue, readBls, rows } from "./economy/sources";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };
const series = (...p: [string, number][]): Point[] => p.map(([d, value]) => ({ time: dayOf(d), value }));

describe("economies (D-126)", () => {
  it("have unique codes and are found by name, code, currency and common words", () => {
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(COUNTRIES.length);
    expect(MAJOR.size).toBe(12);
    expect(["us", "USA", "Japan", "jp", "JPY", "uk", "EU", "eur", "germany", "switz", "EUROPE"].map((t) => findCountry(t)?.code)).toEqual(["US", "US", "JP", "JP", "JP", "GB", "XM", "XM", "DE", "CH", "XM"]);
    expect([findCountry("BTC"), findCountry("")]).toEqual([null, null]);
  });
  it("each bank with dates in the calendar has events", () => {
    for (const c of COUNTRIES.filter((x) => x.events)) expect(officialEvents().filter((e) => e.id.startsWith(c.events!)).length, c.name).toBeGreaterThan(6);
  });
});

describe("economic calculations", () => {
  it("places days, months and quarters at noon of their last day", () => {
    expect([dayOf("2026-12-10"), dayOf("2026-11"), dayOf("2026-Q2"), dayOf("2026-Q4"), dayOf("2028-02")].map((t) => new Date(t * 1000).toISOString())).toEqual(
      ["2026-12-10T12:00:00.000Z", "2026-11-30T12:00:00.000Z", "2026-06-30T12:00:00.000Z", "2026-12-31T12:00:00.000Z", "2028-02-29T12:00:00.000Z"]);
    expect([dayText(dayOf("2026-12-10")), quarterText(dayOf("2026-Q2"))]).toEqual(["10 Dec 2026", "Q2 2026"]);
  });
  it("finds every change of a rate and the value at a time", () => {
    const s = series(["2026-12-08", 3.875], ["2026-12-09", 3.875], ["2026-12-10", 4.125], ["2026-12-11", 4.125]);
    expect(steps(s)).toEqual([{ time: dayOf("2026-12-10"), from: 3.875, to: 4.125 }]);
    expect([valueAt(s, dayOf("2026-12-09"))?.value, valueAt(s, dayOf("2027-01-01"))?.value, valueAt(s, dayOf("2026-12-01"))]).toEqual([3.875, 4.125, null]);
  });
  it("calculates yearly, monthly and absolute changes, and skips a month whose comparison is missing", () => {
    const s = series(["2025-10", 100], ["2025-11", 102], ["2026-01", 103], ["2026-10", 105], ["2026-11", 104.04], ["2026-12", 110]);
    expect(derive(s, "year").map((p) => [new Date(p.time * 1000).toISOString().slice(0, 7), Number(p.value.toFixed(3))])).toEqual([["2026-10", 5], ["2026-11", 2]]);
    expect(derive(s, "difference").map((p) => Number(p.value.toFixed(2)))).toEqual([2, -0.96, 5.96]);
    expect(derive(s, "level")).toEqual(s);
  });
  it("reads the Treasury's file, joins years and measures the gap", () => {
    expect([maturity("1.5 Month")?.label, maturity("3 Mo")?.years, maturity("30 Yr"), maturity("x")]).toEqual(["1.5M", 0.25, { years: 30, label: "30Y" }, null]);
    const a = readTreasury('Date,"1.5 Month","2 Yr","10 Yr"\n01/05/2026,4.34,4.67,4.84\n01/02/2026,,4.70,4.60\n'), b = readTreasury('Date,"2 Yr","10 Yr"\r\n12/31/2025,4.00,4.50\r\n');
    expect(a.days.map((d) => d.values)).toEqual([[null, 4.7, 4.6], [4.34, 4.67, 4.84]]);
    const c = joinCurves([a, b]);
    expect(c.maturities.map((m) => m.label)).toEqual(["1.5M", "2Y", "10Y"]);
    expect(c.days[0]).toEqual({ time: dayOf("2025-12-31"), values: [null, 4, 4.5] });
    expect(spread(c, 10, 2).map((p) => Number(p.value.toFixed(2)))).toEqual([0.5, -0.1, 0.17]);
    expect(yieldOf(c, curveAt(c, dayOf("2026-01-04")), 10)).toBe(4.6);
    expect(curveAt(c, dayOf("2025-01-01"))).toBeNull();
  });
  it("crosses exchange rates through the dollar", () => {
    const days = [{ time: 1, rates: { EUR: 0.8, JPY: 160 } }, { time: 2, rates: { EUR: 0.8, JPY: 176 } }];
    expect([cross(days[0], "EUR", "JPY"), cross(days[0], "USD", "EUR"), cross(days[0], "JPY", "USD"), cross(days[0], "EUR", "XXX")]).toEqual([200, 0.8, 1 / 160, null]);
    expect(crossChange(ratesAt(days, 1), ratesAt(days, 5), "EUR", "JPY")).toBeCloseTo(0.1);
    expect(crossChange(null, days[1]!, "EUR", "JPY")).toBeNull();
  });
});

describe("answers of the sources", () => {
  it("reads BIS and ECB tables and leaves missing values out", () => {
    const got = bySeries(rows("FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\nM,US,2026-10,NaN\nM,US,2026-09,3.7\nM,US,2026-08,3.5\nM,JP,2026-09,\n"), "REF_AREA");
    expect(got.get("US")?.map((p) => p.value)).toEqual([3.5, 3.7]);
    expect(got.has("JP")).toBe(false);
  });
  it("reads the labor bureau's answer and explains a used-up day", () => {
    const body = (data: object[]) => ({ status: "REQUEST_SUCCEEDED", Results: { series: [{ data: data as never }] } });
    expect(readBls(body([{ year: "2026", period: "M11", value: "4.0" }, { year: "2026", period: "M13", value: "9" }, { year: "2025", period: "M10", value: "-" }, { year: "2025", period: "M09", value: "4.4" }]))).toEqual(series(["2025-09", 4.4], ["2026-11", 4]));
    expect(() => readBls({ status: "REQUEST_NOT_PROCESSED", message: ["daily threshold reached"] })).toThrow(/25 questions/);
  });
  it("knows which month must be out", () => {
    expect(monthDue("cpi", Date.UTC(2026, 11, 10, 13, 29))).toBe(dayOf("2026-10"));
    expect(monthDue("cpi", Date.UTC(2026, 11, 10, 13, 31))).toBe(dayOf("2026-11"));
    expect(monthDue("jobs", Date.UTC(2020, 0, 1))).toBeNull();
  });
});

describe("US figures: asked rarely", () => {
  const NOW = Date.UTC(2026, 11, 12);
  beforeEach(() => { bag.clear(); vi.resetModules(); vi.useFakeTimers(); vi.setSystemTime(NOW); });
  const answer = (month: string) => vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: "REQUEST_SUCCEEDED", Results: { series: [{ data: [{ year: "2026", period: month, value: "159" }] }] } }) }));
  it("keeps an answer in the browser and asks again only when a newer month is due", async () => {
    const first = answer("M11");
    vi.stubGlobal("fetch", first);
    await (await import("./economy/sources")).figures("ppi");
    vi.resetModules(); // the page is opened again
    const again = await import("./economy/sources");
    await again.figures("ppi");
    expect(first).toHaveBeenCalledTimes(1); // November's figure comes on 15 December
    vi.setSystemTime(Date.UTC(2026, 11, 15, 10));
    await again.figures("ppi"); // older than three days
    expect(first).toHaveBeenCalledTimes(2);
    vi.setSystemTime(Date.UTC(2027, 0, 14, 13, 31)); // December's figure is out, the answer still ends in November
    await again.figures("ppi"); await again.figures("ppi");
    expect(first).toHaveBeenCalledTimes(3);
    vi.setSystemTime(Date.UTC(2027, 0, 14, 13, 40));
    await again.figures("ppi");
    expect(first).toHaveBeenCalledTimes(3);
    vi.setSystemTime(Date.UTC(2027, 0, 14, 13, 52));
    await again.figures("ppi");
    expect(first).toHaveBeenCalledTimes(4);
    vi.useRealTimers(); vi.unstubAllGlobals();
  });
});

describe("US figures: the daily limit", () => {
  it("stops asking for two hours after the limit, also after a reload", async () => {
    bag.clear(); vi.resetModules(); vi.useFakeTimers(); vi.setSystemTime(Date.UTC(2026, 11, 16, 10));
    const full = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: "REQUEST_NOT_PROCESSED", message: ["the daily threshold has been reached"], Results: {} }) }));
    vi.stubGlobal("fetch", full);
    await expect((await import("./economy/sources")).figures("ppi")).rejects.toThrow(/25 questions/);
    vi.resetModules();
    const again = await import("./economy/sources");
    await expect(again.figures("ppi")).rejects.toThrow(/25 questions/);
    await expect(again.figures("cpi")).rejects.toThrow(/25 questions/);
    expect(full).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.UTC(2026, 11, 16, 12, 1));
    await expect(again.figures("ppi")).rejects.toThrow();
    expect(full).toHaveBeenCalledTimes(2);
    vi.useRealTimers(); vi.unstubAllGlobals();
  });
});

describe("results of past events", () => {
  const event = (id: string) => officialEvents().find((e) => e.id === id)!;
  const month = (n: number) => `${2025 + Math.floor((n - 1) / 12)}-${String(((n - 1) % 12) + 1).padStart(2, "0")}`;
  const index = series(...Array.from({ length: 23 }, (_, k): [string, number] => [month(k + 1), 100 * 1.002 ** k]));
  it("names the figure of the month an event is about, with the one before", () => {
    const got = { CUUR0000SA0: index, CUSR0000SA0: index, CUUR0000SA0L1E: index };
    const text = resultOf(event("cpi-2026-12-10"), { figures: { cpi: got }, rates: null }, Date.UTC(2026, 11, 11))!;
    expect(text).toContain("consumer prices, over a year: 2.4 % (before: 2.4 %)");
    expect(text).toContain("consumer prices, over a month: 0.2 % (before: 0.2 %)");
    // A missing month is named, not passed over.
    const gap = { CUUR0000SA0: index.filter((_, k) => k !== 9), CUSR0000SA0: [], CUUR0000SA0L1E: [] };
    expect(resultOf(event("cpi-2026-12-10"), { figures: { cpi: gap }, rates: null }, Date.UTC(2026, 11, 11))).toBe("consumer prices, over a year: 2.4 % (Sept 2026: 2.4 %)");
    // October's event is answered with October's figure, not with the newest one; a future event not at all.
    expect(resultOf(event("cpi-2026-12-10"), { figures: { cpi: { ...got, CUUR0000SA0: index.slice(0, -1), CUSR0000SA0: [], CUUR0000SA0L1E: [] } }, rates: null }, Date.UTC(2026, 11, 11))).toBeNull();
    expect(resultOf(event("cpi-2027-01-13"), { figures: { cpi: got }, rates: null }, Date.UTC(2026, 11, 11))).toBeNull();
  });
  it("reports a rate change when the new rate starts, and 'unchanged' only after ten days", () => {
    const rates = (...p: [string, number][]) => ({ figures: {}, rates: new Map([["US", series(...p)], ["XM", series(...p)]]) }), later = Date.UTC(2027, 0, 20);
    expect(resultOf(event("fomc-2026-12-09"), rates(["2026-12-08", 3.875], ["2026-12-09", 3.875], ["2026-12-10", 4.125]), later)).toBe("key rate raised from 3.875 % to 4.125 % (middle of the Fed's range)");
    expect(resultOf(event("ecb-2026-12-17"), rates(["2026-12-16", 2.5], ["2026-12-20", 2.5]), later)).toBeNull();
    expect(resultOf(event("ecb-2026-12-17"), rates(["2026-12-16", 2.5], ["2026-12-23", 2.25]), later)).toBe("key rate cut from 2.50 % to 2.25 %");
    expect(resultOf(event("ecb-2026-12-17"), rates(["2026-12-16", 2.5], ["2026-12-27", 2.5]), later)).toBe("key rate unchanged at 2.50 %");
    expect([noResult("ecb-2026-12-17"), noResult("gdp-x"), noResult("minutes-2026-12-30")]).toEqual(["not in yet", "see bea.gov", ""]);
  });
  it("writes figures as people read them", () => {
    const f = (id: string) => FIGURES.find((x) => x.id === id)!;
    expect([figureText(f("JOBS"), -6), figureText(f("JOBS"), 64.2), figureText(f("CPI"), -0.04), figureText(f("CPI"), -0.31), figureText(f("CPI"), null), rateText(4.125), rateText(2.5), rateText(0)])
      .toEqual(["−6,000", "+64,200", "0.0 %", "−0.3 %", "–", "4.125 %", "2.50 %", "0.00 %"]);
    expect(figureValues(f("JOBS"), { CES0000000001: series(["2026-10", 159215], ["2026-11", 159209]) })[0]!.value).toBe(-6);
  });
});
