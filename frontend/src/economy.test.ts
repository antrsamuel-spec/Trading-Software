import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { officialEvents } from "./calendar/events";
import { COUNTRIES, findCountry, MAJOR } from "./economy/countries";
import { breakeven, expectedLater, movesOf, ratePath, sheetOf, smoothLine } from "./economy/curves";
import { FIGURES, figureText, figureValues, noResult, rateText, resultOf, sideBySide } from "./economy/figures";
import { cross, crossChange, curveAt, dayOf, dayText, derive, joinCurves, maturity, quarterText, ratesAt, readFedRate, readTreasury, spread, steps, valueAt, yieldOf, DAY, type Curve, type Point } from "./economy/measures";
import { addWeeks, FLOWS, gapBefore, readEnergy, seasonAt, weeksOf, yearOf, type EnergyFile } from "./economy/energy";
import { addsOver, MAIN, partTable, usualOf } from "./economy/prices";
import { bySeries, monthDue, readBls, readDbnomics, rows } from "./economy/sources";
import oil from "./economy/us_energy.json";
import shipped from "./economy/us_figures.json";
import { strengths } from "./terminal/EconomyScreens";
import { wordOf } from "./terminal/EnergyScreen";
import { ahead, curveWords } from "./terminal/RatesScreens";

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
  const answer = (month: string, year = "2026") => vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: "REQUEST_SUCCEEDED", Results: { series: [{ data: [{ year, period: month, value: "159" }] }] } }) }));
  const full = () => vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: "REQUEST_NOT_PROCESSED", message: ["the daily threshold has been reached"], Results: {} }) }));
  const newest = (s: Point[] | undefined) => new Date(s![s!.length - 1]!.time * 1000).toISOString().slice(0, 7);
  beforeEach(() => { bag.clear(); vi.resetModules(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("ten years come with the app; the bureau is asked only when a newer month is due", async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 26));
    const first = answer("M12");
    vi.stubGlobal("fetch", first);
    const got = await (await import("./economy/sources")).figures("ppi");
    expect([newest(got.WPUFD4), got.WPUFD4!.length > 100, first.mock.calls.length]).toEqual(["2026-11", true, 0]); // December's figure comes on 14 January
    vi.setSystemTime(Date.UTC(2027, 0, 14, 13, 31));
    vi.resetModules(); // the page is opened again
    const again = await import("./economy/sources"), fresh = (await again.figures("ppi")).WPUFD4!;
    expect([newest(fresh), fresh.length, first.mock.calls.length]).toEqual(["2026-12", got.WPUFD4!.length + 1, 1]);
    vi.resetModules();
    expect(newest((await (await import("./economy/sources")).figures("ppi")).WPUFD4)).toBe("2026-12"); // kept in the browser
    expect(first).toHaveBeenCalledTimes(1);
  });
  it("looks again every 20 minutes while the new month is not in yet", async () => {
    vi.setSystemTime(Date.UTC(2027, 0, 14, 13, 31));
    const old = answer("M11");
    vi.stubGlobal("fetch", old);
    const { figures } = await import("./economy/sources");
    await figures("ppi"); await figures("ppi");
    vi.setSystemTime(Date.UTC(2027, 0, 14, 13, 40)); await figures("ppi");
    expect(old).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.UTC(2027, 0, 14, 13, 52)); await figures("ppi");
    expect(old).toHaveBeenCalledTimes(2);
    vi.setSystemTime(Date.UTC(2027, 0, 14, 20)); await figures("ppi");
    expect(old).toHaveBeenCalledTimes(3);
  });
  it("shows older figures and says why when the day's questions are used up, and waits two hours, also after a reload", async () => {
    vi.setSystemTime(Date.UTC(2027, 0, 15, 10));
    const none = full();
    vi.stubGlobal("fetch", none);
    const one = await import("./economy/sources"), got = await one.figures("ppi");
    expect([newest(got.WPUFD4), one.lateNote("ppi", got)]).toEqual(["2026-11", expect.stringMatching(/25 questions/)]);
    vi.resetModules();
    const again = await import("./economy/sources");
    await again.figures("ppi"); await again.figures("cpi");
    expect(none).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.UTC(2027, 0, 15, 17)); await again.figures("ppi");
    expect(none).toHaveBeenCalledTimes(2);
  });
  it("asks for the parts of inflation over two days: first the yearly, then the monthly changes", async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 26));
    const asked: string[] = [], year = (s: string) => (s.startsWith("CU") ? "M12" : "M11");
    vi.stubGlobal("fetch", vi.fn(async (url: string) => { const s = url.split("/").pop()!; asked.push(s); return (await answer(year(s))()); }));
    expect(Object.keys((await (await import("./economy/sources")).priceParts()).series).length).toBe(31);
    expect(asked).toEqual([]);
    vi.resetModules(); vi.setSystemTime(Date.UTC(2027, 0, 13, 15));
    const now = await import("./economy/sources"), day1 = await now.priceParts();
    expect(asked.filter((s) => s.startsWith("CUUR")).length).toBe(2 + 14); // the headline's two and every part
    expect([newest(day1.series.CUUR0000SAH1), newest(day1.series.CUSR0000SAH1)]).toEqual(["2026-12", "2026-11"]);
    await now.priceParts();
    expect(asked.length).toBe(3 + 14);
    vi.resetModules(); vi.setSystemTime(Date.UTC(2027, 0, 14, 12));
    const day2 = await (await import("./economy/sources")).priceParts();
    expect([asked.length, newest(day2.series.CUSR0000SAH1), day2.series.CUUR0000SAH1!.length > 100]).toEqual([3 + 14 + 14, "2026-12", true]);
  });
  it("reads growth from DBnomics and refuses an answer without it", async () => {
    expect(readDbnomics({ series: { docs: [{ series_code: "A191RL-Q", period: ["2026-Q2", "2026-Q3"], value: ["NA", 4.3] }] } })).toEqual({ "A191RL-Q": [{ time: dayOf("2026-Q3"), value: 4.3 }] });
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ series: { docs: [] } }) })));
    await expect((await import("./economy/sources")).figures("gdp")).rejects.toThrow(/DBnomics/);
  });
});

describe("what inflation is made of (D-144)", () => {
  const file = shipped as unknown as { months: string[]; series: Record<string, (number | null)[]>; weights: Record<string, Record<string, number>> };
  const all = Object.fromEntries(Object.entries(file.series).map(([s, v]) => [s, v.flatMap((value, k) => (value === null ? [] : [{ time: Date.UTC(2017, k + 1, 0, 12) / 1000, value }]))]));
  it("the four groups weigh 100 % and add up to the published inflation in every month", () => {
    for (const [december, w] of Object.entries(file.weights)) expect(MAIN.reduce((a, p) => a + w[p.id]!, 0), december).toBeCloseTo(100, 1);
    const months = addsOver(all, file.weights, 200);
    expect(months.length).toBeGreaterThan(90);
    for (const m of months) expect(Math.abs(m.parts.reduce((a, b) => a + b, 0) - m.total), String(m.month)).toBeLessThan(0.012);
  });
  it("shows the newest month with weights moved on by the prices, and leaves out what the numbers do not allow", () => {
    const t = partTable(all, file.weights)!, row = (id: string) => t.rows.find((r) => r.part.id === id)!;
    expect([t.month, t.monthly]).toEqual([2026 * 12 + 10, 2026 * 12 + 10]);
    expect([t.total.year!.toFixed(1), row("SA0E").year!.toFixed(1), row("SAH1").months.length]).toEqual(["3.7", "13.9", 13]);
    expect([row("SAS4").weight, row("SETA01").adds]).toEqual([null, null]);
    expect(row("SA0E").weight!).toBeCloseTo(6.38 * (318.512 / all.CUUR0000SA0E!.find((p) => p.time === dayOf("2025-12"))!.value) / (336.04 / all.CUUR0000SA0!.find((p) => p.time === dayOf("2025-12"))!.value), 2);
    expect(row("SAF11").adds! + row("SEFV").adds!).toBeCloseTo(row("SAF1").adds!, 1);
    expect(partTable({}, {})).toBeNull();
  });
  it("without new weights the last ones move on, and without a comparison month nothing is guessed", () => {
    const old = { "2024-12": file.weights["2024-12"]! }, m = 2026 * 12 + 10, exact = addsOver(all, file.weights, 1)[0]!, near = addsOver(all, old, 1)[0]!;
    expect(near.month).toBe(m);
    expect(Math.abs(near.parts[3]! - exact.parts[3]!)).toBeLessThan(0.05);
    expect(addsOver(all, file.weights, 200).some((x) => x.month === 2026 * 12 + 9 || x.month === 2025 * 12 + 9)).toBe(false); // October 2025 was never published
  });
  it("says how unusual a figure is", () => {
    const s = Array.from({ length: 24 }, (_, k) => ({ time: Date.UTC(2025, k + 1, 0, 12) / 1000, value: k === 23 ? 6 : k % 2 ? 1 : 3 })), u = usualOf(s)!;
    expect([u.low, u.high, u.count]).toEqual([1, 6, 24]);
    expect(u.score!).toBeCloseTo((6 - u.mean) / Math.sqrt(s.reduce((a, p) => a + (p.value - u.mean) ** 2, 0) / 23));
    expect([usualOf(s.slice(0, 5)), usualOf([]), usualOf(s.map((p) => ({ ...p, value: 2 })))!.score]).toEqual([null, null, null]);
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
  it("sets previous and actual side by side, and only previous before the release", () => {
    const got = { CUUR0000SA0: index, CUSR0000SA0: [], CUUR0000SA0L1E: [] }, known = { figures: { cpi: got }, rates: null };
    expect(sideBySide(event("cpi-2026-12-10"), known, Date.UTC(2026, 11, 11))).toEqual([{ name: "Consumer prices, over a year", previous: "2.4 %", actual: "2.4 %", month: null }]);
    expect(sideBySide(event("cpi-2027-01-13"), known, Date.UTC(2026, 11, 11))).toEqual([{ name: "Consumer prices, over a year", previous: "2.4 %", actual: null, month: "Nov 2026" }]);
    expect(sideBySide(event("fomc-2026-12-09"), known, Date.UTC(2026, 11, 11))).toEqual([]);
  });
  it("reports a rate change when the new rate starts, and 'unchanged' only after ten days", () => {
    const rates = (...p: [string, number][]) => ({ figures: {}, rates: new Map([["US", series(...p)], ["XM", series(...p)]]) }), later = Date.UTC(2027, 0, 20);
    expect(resultOf(event("fomc-2026-12-09"), rates(["2026-12-08", 3.875], ["2026-12-09", 3.875], ["2026-12-10", 4.125]), later)).toBe("key rate raised from 3.875 % to 4.125 % (middle of the Fed's range)");
    expect(resultOf(event("ecb-2026-12-17"), rates(["2026-12-16", 2.5], ["2026-12-20", 2.5]), later)).toBeNull();
    expect(resultOf(event("ecb-2026-12-17"), rates(["2026-12-16", 2.5], ["2026-12-23", 2.25]), later)).toBe("key rate cut from 2.50 % to 2.25 %");
    expect(resultOf(event("ecb-2026-12-17"), rates(["2026-12-16", 2.5], ["2026-12-27", 2.5]), later)).toBe("key rate unchanged at 2.50 %");
    expect([noResult("ecb-2026-12-17"), noResult("gdp-x"), noResult("minutes-2026-12-30")]).toEqual(["not in yet", "not in yet", ""]);
    const growth = { "A191RL-Q": series(["2026-Q2", 2.2], ["2026-Q3", 4.3]) }, prices = { "DPCERG-M": index, "DPCCRG-M": index };
    expect(resultOf(event("gdp-20261223T1330"), { figures: { gdp: growth }, rates: null }, later)).toBe("growth of the economy, annual pace: 4.3 % (before: 2.2 %), newest estimate");
    expect(resultOf(event("pce-20261223T1330"), { figures: { pce: prices }, rates: null }, later)).toContain("core prices of private spending, over a year: 2.4 % (before: 2.4 %)");
  });
  it("writes figures as people read them", () => {
    const f = (id: string) => FIGURES.find((x) => x.id === id)!;
    expect([figureText(f("JOBS"), -6), figureText(f("JOBS"), 64.2), figureText(f("CPI"), -0.04), figureText(f("CPI"), -0.31), figureText(f("CPI"), null), rateText(4.125), rateText(2.5), rateText(0)])
      .toEqual(["−6,000", "+64,200", "0.0 %", "−0.3 %", "–", "4.125 %", "2.50 %", "0.00 %"]);
    expect(figureValues(f("JOBS"), { CES0000000001: series(["2026-10", 159215], ["2026-11", 159209]) })[0]!.value).toBe(-6);
  });
});

describe("yield curves over time and the rate path (D-144)", () => {
  const start = dayOf("2026-01-05"), lengths = [1 / 12, 0.25, 0.5, 1, 2, 5, 10], maturities = lengths.map((years) => ({ years, label: years < 1 ? `${Math.round(years * 12)}M` : `${years}Y` }));
  const flat = (values: (number | null)[], days = 1): Curve => ({ maturities, days: Array.from({ length: days }, (_, k) => ({ time: start + k * DAY, values })) });
  it("measures moves over a week, a month and a year only where a value that old exists", () => {
    const s = Array.from({ length: 41 }, (_, k) => ({ time: start + k * DAY, value: 4 + k / 100 })), m = movesOf(s)!;
    expect([m.now, m.day!.toFixed(2), m.week!.toFixed(2), m.month!.toFixed(2), m.quarter, m.year, m.low, m.high]).toEqual([4.4, "0.01", "0.07", "0.30", null, null, 4, 4.4]);
    expect(movesOf([{ time: start, value: 2 }, { time: start + DAY, value: 3 }], true)!.day).toBe(0.5);
    expect(movesOf([])).toBeNull();
  });
  it("takes inflation-protected from ordinary yields on days that both have", () => {
    const real: Curve = { maturities: [{ years: 5, label: "5Y" }, { years: 7, label: "7Y" }, { years: 10, label: "10Y" }], days: [{ time: start, values: [2.7, 2.77, 2.87] }, { time: start + 9 * DAY, values: [1, 1, 1] }] };
    expect(breakeven(flat([4, 4, 4, 4, 4, 5.01, 5.04]), real)).toEqual({ maturities: [{ years: 5, label: "5Y" }, { years: 10, label: "10Y" }], days: [{ time: start, values: [2.31, 2.17] }] });
  });
  it("averages days into the rows of a surface, keeps the newest day, drops lengths with holes and fills single gaps", () => {
    const c = flat([1, 2, null, 4, 5, 6, 7], 101);
    c.days[100] = { time: start + 100 * DAY, values: [9, 9, null, null, 9, 9, 9] }; c.days[40] = { time: start + 40 * DAY, values: [1, null, null, 4, 5, 6, 7] };
    const s = sheetOf(c, 60);
    expect(s.days.length).toBe(51); expect(s.days[50]).toBe(start + 100 * DAY); expect(s.days[49]).toBe(start + 99 * DAY);
    expect(s.maturities.map((m) => m.label)).toEqual(["1M", "3M", "1Y", "2Y", "5Y", "10Y"]);
    expect([s.values[0], s.values[50]]).toEqual([[1, 2, 4, 5, 6, 7], [9, 9, 4, 9, 9, 9]]);
  });
  it("draws a line through the points without swinging beyond them", () => {
    const f = smoothLine([0, 1, 2, 3], [0, 0, 5, 5]);
    expect([f(-1), f(0.5), f(1), f(2), f(2.5), f(9)]).toEqual([0, 0, 0, 5, 5, 5]);
    for (let x = 1; x < 2; x += 0.1) { expect(f(x)).toBeGreaterThanOrEqual(0); expect(f(x)).toBeLessThanOrEqual(5); }
  });
  it("reads a rise after the second decision out of the yields, and nothing where nothing is priced in", () => {
    // Key rate 4; it rises to 4.5 after 0.25 years. A loan until T pays the average rate until T, and 0.1 more than the key rate.
    const y = (t: number) => 0.1 + (t <= 0.25 ? 4 : (4 * 0.25 + 4.5 * (t - 0.25)) / t), meetings = [0.1, 0.25, 0.5, 1].map((t) => (start + t * 365 * DAY) * 1000);
    const p = ratePath(flat(lengths.map(y)), 4, meetings, start * 1000)!;
    expect(p.gap).toBeCloseTo(0.1);
    expect(p.steps.map((s) => Math.abs(s.rate - [4, 4.5, 4.5, 4.5][p.steps.indexOf(s)]!) < 0.12)).toEqual([true, true, true, true]);
    expect(ratePath(flat(lengths.map(() => 4.1)), 4, meetings, start * 1000)!.steps.map((s) => Number(s.change.toFixed(6)))).toEqual([0, 0, 0, 0]);
    expect(ratePath(flat([null, null, 4, 4, 4, 4, 4]), 4, meetings, start * 1000)).toBeNull();
    expect(expectedLater(flat(lengths.map(() => 4.1), 5), [{ time: start, value: 4 }], start + 3 * DAY, 182)).toBeCloseTo(4);
    expect(expectedLater(flat(lengths.map(() => 4.1), 5), [{ time: start, value: 4 }], start - DAY, 182)).toBeNull();
  });
  it("draws the estimate day by day without weekends, a step on the day of each decision", () => {
    const from = { time: dayOf("2026-01-08"), value: 4 }, line = ahead(from, [{ time: dayOf("2026-01-13") * 1000, rate: 4.2 }, { time: dayOf("2026-01-15") * 1000, rate: 4.4 }]);
    expect(line.slice(0, 7).map((p) => [new Date(p.time * 1000).getUTCDate(), p.value])).toEqual([[8, 4], [9, 4], [12, 4], [13, 4.2], [14, 4.2], [15, 4.4], [16, 4.4]]);
    expect(ahead(from, [])).toEqual([from]);
  });
  it("reads the Fed's range and the words behind GC", () => {
    expect(readFedRate("Effective Date,Rate Type,Target Rate From (%),Target Rate To (%)\n12/23/2026,EFFR,4.00,4.25\n12/09/2026,EFFR,3.75,4.00\n12/08/2026,EFFR,,\n")).toEqual([{ time: dayOf("2026-12-09"), value: 3.875 }, { time: dayOf("2026-12-23"), value: 4.125 }]);
    expect(readFedRate("<html>")).toEqual([]);
    expect([curveWords(""), curveWords("eu 3d real"), curveWords("US BREAKEVEN 5Y 3D"), curveWords("both 3d")]).toEqual([{ area: "US", what: "YIELD", land: false, long: false }, { area: "EU", what: "YIELD", land: true, long: false }, { area: "US", what: "INFLATION", land: true, long: true }, { area: "BOTH", what: "YIELD", land: false, long: false }]);
  });
});

describe("US oil and gas by week (D-144)", () => {
  const file = oil as unknown as EnergyFile, all = readEnergy(file), WEEK = 7 * DAY;
  it("the file has every series of the page, week by week without a gap at the end", () => {
    for (const f of FLOWS) { expect(all[f.id]!.length, f.id).toBeGreaterThan(500); expect(gapBefore(all[f.id]!), f.id).toBe(0); expect(wordOf(f.id)).toMatch(/^[A-Z]+$/); }
    expect(new Date(all.WCESTUS1![0]!.time * 1000).getUTCDay()).toBe(5);
  });
  it("agrees with the agency's own five-year average of gas in storage", () => {
    // Weekly Natural Gas Storage Report of 23 December 2026: 3,655 billion cubic feet, five-year average 3,428, 6.6 % above it.
    const gas = all.NW2_EPG0_SWO_R48_BCF!.filter((p) => p.time <= dayOf("2026-12-18")), now = gas[gas.length - 1]!, s = seasonAt(gas, now.time)!;
    expect(now).toEqual({ time: dayOf("2026-12-18"), value: 3655 });
    expect(Math.abs(s.mean / 3428 - 1)).toBeLessThan(0.004);
    expect(seasonAt(gas.slice(-150), now.time)).toBeNull(); // too few years
  });
  it("adds newer weeks, replaces corrected ones and counts missing weeks", () => {
    const more = weeksOf({ oil: { week: "2027-01-08", released: "2027-01-13", values: { WCESTUS1: 420000, WPULEUS3: 95 } }, gas: { weeks: { "2027-01-08": 3300, "2027-01-01": 3400 } } });
    const joined = addWeeks({ WCESTUS1: all.WCESTUS1!, WPULEUS3: all.WPULEUS3!, NW2_EPG0_SWO_R48_BCF: all.NW2_EPG0_SWO_R48_BCF! }, more), last = joined.WCESTUS1!;
    expect(last[last.length - 1]).toEqual({ time: dayOf("2027-01-08"), value: 420000 });
    expect([gapBefore(last), gapBefore(joined.NW2_EPG0_SWO_R48_BCF!), gapBefore([])]).toEqual([Math.round((dayOf("2027-01-08") - all.WCESTUS1![all.WCESTUS1!.length - 1]!.time) / WEEK) - 1, 0, 0]);
    const fixed = addWeeks({ X: [{ time: 7, value: 1 }] }, { X: [{ time: 7, value: 2 }] });
    expect(fixed.X).toEqual([{ time: 7, value: 2 }]);
    expect(weeksOf({ oil: null, gas: null })).toEqual({});
  });
  it("lays a year out week by week with the year before and what is usual", () => {
    const y = yearOf(all.WCESTUS1!.filter((p) => p.time <= dayOf("2026-12-18")))!, now = y.rows.filter((r) => r.now !== null);
    expect([y.year, y.rows.length, now.length]).toEqual([2026, 52, 51]);
    expect(now[50]).toMatchObject({ now: 423309, time: dayOf("2026-12-18") });
    expect(y.rows.every((r) => r.season && r.season.low <= r.season.mean && r.season.mean <= r.season.high && r.at >= 0 && r.at < 1)).toBe(true);
    expect(yearOf([])).toBeNull();
  });
  it("ranks currencies by their average change against the others", () => {
    const change = (a: string, b: string) => ({ A: 3, B: 1, C: 0 } as Record<string, number>)[a]! - ({ A: 3, B: 1, C: 0 } as Record<string, number>)[b]!;
    expect(strengths(change, ["C", "A", "B"])).toEqual([{ name: "A", mean: 2.5 }, { name: "B", mean: -0.5 }, { name: "C", mean: -2 }]);
    expect(strengths(() => null, ["A", "B"])).toEqual([]);
  });
});
