/**
 * Official economic data (D-126), asked by this browser itself: central-bank rates, inflation, debt and currency
 * strength from the BIS, the euro curve from the ECB, reference exchange rates from Frankfurter (the ECB's), US figures
 * from the Bureau of Labor Statistics and, through DBnomics, the Bureau of Economic Analysis, the Fed's rate from the New York
 * Fed. US Treasury yields come through this site, because the Treasury does not let
 * other pages read its file.
 */
import { EDITION } from "../connections";
import { officialEvents } from "../calendar/events";
import { addWeeks, readEnergy, weeksOf, type EnergyFile, type EnergyWeekAnswer, type Weekly } from "./energy";
import { adjusted, measured, PARTS, type Weights } from "./prices";
import { DAY, dayOf, joinCurves, readFedRate, readTreasury, type Curve, type Point, type RateDay } from "./measures";

const BIS = "https://stats.bis.org/api/v1/data", ECB = "https://data-api.ecb.europa.eu/service/data", FX = "https://api.frankfurter.dev/v1",
  BLS = "https://api.bls.gov/publicAPI/v1/timeseries/data", NYFED = "https://markets.newyorkfed.org/api/rates/unsecured/effr";
const HOUR = 3_600_000, WAIT = 30_000;

export async function ask(url: string, who: string): Promise<Response> {
  let r: Response;
  try { r = await fetch(url, { signal: AbortSignal.timeout(WAIT) }); } catch { throw new Error(`${who} could not be reached.`); }
  if (r.status === 429) throw new Error(`${who} asks for a pause. Try again in a few minutes.`);
  if (!r.ok && r.status !== 404) throw new Error(`${who} answered with an error (${r.status}).`);
  return r;
}

// ---- kept answers --------------------------------------------------------------------------------

const memory = new Map<string, { at: number; data: Promise<unknown> }>();
/** The same question is asked once per `age`; a failed answer is not kept. */
export function kept<T>(key: string, age: number, load: () => Promise<T>): Promise<T> {
  const have = memory.get(key);
  if (have && Date.now() - have.at < age) return have.data as Promise<T>;
  const data = load();
  memory.set(key, { at: Date.now(), data });
  data.catch(() => { if (memory.get(key)?.data === data) memory.delete(key); });
  return data;
}

export const ECONOMY_KEY = "economy.v1";
interface Stored { at: number; data: unknown }
const store = (): Record<string, Stored> => { try { const v: unknown = JSON.parse(localStorage.getItem(ECONOMY_KEY) ?? "{}"); return v && typeof v === "object" ? v as Record<string, Stored> : {}; } catch { return {}; } };
function save(key: string, data: unknown): void {
  try { localStorage.setItem(ECONOMY_KEY, JSON.stringify({ ...store(), [key]: { at: Date.now(), data } })); } catch { /* storage full or off: asked again next time */ }
}

// ---- BIS -----------------------------------------------------------------------------------------

type Row = Record<string, string>;
/** Comma-separated answers of BIS and ECB ("dataonly": no quoted cells). */
export function rows(text: string): Row[] {
  const [head, ...lines] = text.trim().split(/\r?\n/), names = (head ?? "").split(",");
  return lines.map((l) => { const v = l.split(","); return Object.fromEntries(names.map((n, i) => [n, v[i] ?? ""])); });
}
/** Rows -> one series per value of `by`, oldest first; missing values are left out. */
export function bySeries(list: readonly Row[], by: string): Map<string, Point[]> {
  const out = new Map<string, Point[]>();
  for (const r of list) {
    const value = Number(r.OBS_VALUE), time = dayOf(r.TIME_PERIOD ?? "");
    if (!r.OBS_VALUE || !Number.isFinite(value) || !Number.isFinite(time)) continue;
    const s = out.get(r[by]!);
    if (s) s.push({ time, value }); else out.set(r[by]!, [{ time, value }]);
  }
  for (const s of out.values()) s.sort((a, b) => a.time - b.time);
  return out;
}

// ---- the stored copy -----------------------------------------------------------------------------

/** The BIS statistics as of one day (D-166), made by scripts/bis_snapshot.py and loaded only when the BIS cannot be asked. */
interface Copy {
  made: string;
  rates: Record<string, Run>;
  inflation: Record<string, Pair[]>;
  strength: Record<string, Pair[]>;
  debt: Record<string, Partial<Record<"G" | "H", Pair[]>>>;
  houses: Record<string, Pair[]>;
}
type Pair = [string, number];
export interface Run { end: string; changes: [string, number | null][] }

const points = (list: readonly Pair[] = []): Point[] => list.map(([period, value]) => ({ time: dayOf(period), value }));

/** One value per day from the days of change; a null opens a hole that stays a hole. */
export function unroll(run: Run | undefined): Point[] {
  const out: Point[] = [];
  run?.changes.forEach(([from, value], i) => {
    const next = run.changes[i + 1], stop = next ? dayOf(next[0]) - DAY : dayOf(run.end);
    if (value !== null) for (let time = dayOf(from); time <= stop; time += DAY) out.push({ time, value });
  });
  return out;
}

const copies = new WeakMap<object, string>();
/** The day of the stored copy an answer comes from, or null for a live answer. */
export const copyOf = (data: unknown): string | null => (data && typeof data === "object" ? copies.get(data) ?? null : null);

/** The live answer; if that fails, the same from the stored copy. A copy with nothing to say leaves the error standing. */
async function orCopy<T extends Point[] | Map<string, Point[]>>(live: () => Promise<T>, pick: (c: Copy) => T): Promise<T> {
  try { return await live(); } catch (e) {
    if (EDITION === "empty") throw e;   // no copy ships with that build (D-195)
    const file = (await import("./bis_stored.json")).default as unknown as Copy, data = pick(file);
    if (!(data instanceof Map ? data.size : data.length)) throw e;
    copies.set(data, file.made);
    return data;
  }
}
const from = (list: Point[], month: string) => list.filter((p) => p.time >= dayOf(month));
const each = <V>(set: Record<string, V>, read: (v: V) => Point[]) => new Map(Object.entries(set).map(([area, v]) => [area, read(v)]));

/** A BIS table; no such series (404) is an empty table. */
const bis = (path: string, by: string, age = 2 * HOUR) => kept(`bis:${path}:${by}`, age, async () => {
  const r = await ask(`${BIS}/${path}&format=csv&detail=dataonly`, "The BIS");
  return r.status === 404 ? new Map<string, Point[]>() : bySeries(rows(await r.text()), by);
});
const since = (years: number) => `${new Date().getUTCFullYear() - years}-${String(new Date().getUTCMonth() + 1).padStart(2, "0")}`;

/** Key rates of every central bank, day by day for three years. */
export const allRates = () => orCopy(() => bis(`WS_CBPOL/D?startPeriod=${since(3)}-01`, "REF_AREA"), (c) => each(c.rates, (r) => from(unroll(r), since(3))));
/** Newest yearly inflation of every country. */
export const allInflation = () => orCopy(() => bis("WS_LONG_CPI/M..771?lastNObservations=3", "REF_AREA"), (c) => each(c.inflation, (l) => points(l.slice(-3))));
/** Each currency against those of its trading partners, day by day for a year and a bit (the same values as on the country's page). */
export const allStrength = () => orCopy(() => bis(`WS_EER/D.N.B?startPeriod=${new Date(Date.now() - 400 * DAY * 1000).toISOString().slice(0, 10)}`, "REF_AREA"),
  (c) => each(c.strength, (l) => points(l).filter((p) => p.time >= Date.now() / 1000 - 401 * DAY)));

const one = (m: Map<string, Point[]>, key: string) => m.get(key) ?? [];
export const rateOf = (area: string, years: number) => orCopy(async () => one(await bis(`WS_CBPOL/D.${area}?startPeriod=${since(years)}-01`, "REF_AREA"), area), (c) => from(unroll(c.rates[area]), since(years)));
export const inflationOf = (area: string, years: number) => orCopy(async () => one(await bis(`WS_LONG_CPI/M.${area}.771?startPeriod=${since(years)}`, "REF_AREA"), area), (c) => from(points(c.inflation[area]), since(years)));
export const strengthOf = (area: string, years: number) => orCopy(async () => one(await bis(`WS_EER/D.N.B.${area}?startPeriod=${since(years)}-01`, "REF_AREA"), area), (c) => from(points(c.strength[area]), since(years)));
/** Debt of the government ("G") and of households ("H") in percent of a year's output. */
export const debtOf = (area: string) => orCopy(() => bis(`WS_TC/Q.${area}.G+H.A.M.770.A?lastNObservations=5`, "TC_BORROWERS"), (c) => each(c.debt[area] ?? {}, points));
/** Yearly change of house prices after inflation. */
export const housesOf = (area: string) => orCopy(async () => one(await bis(`WS_SPP/Q.${area}.R.771?lastNObservations=1`, "REF_AREA"), area), (c) => points(c.houses[area]));

// ---- the Fed's key rate --------------------------------------------------------------------------

/** Middle of the range the Fed aims at, one value per banking day. The New York Fed has it a day later, the BIS often needs a week. */
export const fedRate = (years: number) => kept(`fed:${years}`, HOUR, async () => {
  const now = new Date(), day = (d: Date) => d.toISOString().slice(0, 10);
  const r = await ask(`${NYFED}/search.csv?startDate=${day(new Date(now.getTime() - (years * 365.25 + 7) * DAY * 1000))}&endDate=${day(now)}`, "The New York Fed"), got = readFedRate(await r.text());
  if (!got.length) throw new Error("The New York Fed sent no key rate.");
  return got;
});

// ---- yield curves --------------------------------------------------------------------------------

/** The US Treasury's yields of this year and the `back` years before; `real`: of its inflation-protected loans. */
export async function usCurve(back = 1, real = false): Promise<Curve> {
  return kept(`treasury${real ? "-real" : ""}:${back}`, HOUR / 2, async () => {
    const now = new Date().getUTCFullYear();
    const read = async (y: number) => {
      const r = await ask(`/feeds/treasury${real ? "-real" : ""}/${y}.csv`, "The US Treasury");
      const text = r.ok ? await r.text() : "";
      // In the first days of January the new file may not exist yet.
      if (!text.startsWith("Date,")) { if (y === now) return null; throw new Error("The US Treasury's yields could not be read."); }
      return readTreasury(text);
    };
    const years = await Promise.all(Array.from({ length: back + 1 }, (_, k) => now - back + k).map(read));
    // Without this year's file, one more year back: else there would be nothing to compare "a year ago" with.
    if (years[years.length - 1] === null) years.unshift(await read(now - back - 1));
    return joinCurves(years.filter((y): y is Curve => y !== null));
  });
}

const EURO = ["3M", "6M", "1Y", "2Y", "3Y", "5Y", "7Y", "10Y", "20Y", "30Y"];
const euroMaturities = EURO.map((label) => ({ label, years: label.endsWith("M") ? parseInt(label) / 12 : parseInt(label) }));
/** Government bonds of the euro area with the best rating. The ECB's server is slow, so the answer is kept for six hours. */
export async function euroCurve(): Promise<Curve> {
  return kept("ecb", 6 * HOUR, async () => {
    const have = store().ecb;
    if (have && Date.now() - have.at < 6 * HOUR && Array.isArray(have.data)) return { maturities: euroMaturities, days: have.data as Curve["days"] };
    const from = new Date(Date.now() - 400 * DAY * 1000).toISOString().slice(0, 10);
    const r = await ask(`${ECB}/YC/B.U2.EUR.4F.G_N_A.SV_C_YM.${EURO.map((m) => `SR_${m}`).join("+")}?startPeriod=${from}&format=csvdata&detail=dataonly`, "The European Central Bank");
    if (!r.ok) throw new Error("The European Central Bank has no yields for this period.");
    const by = bySeries(rows(await r.text()), "DATA_TYPE_FM"), days = new Map<number, (number | null)[]>();
    EURO.forEach((m, i) => { for (const p of by.get(`SR_${m}`) ?? []) { const d = days.get(p.time) ?? EURO.map(() => null); d[i] = Math.round(p.value * 1000) / 1000; days.set(p.time, d); } });
    const list = [...days].sort((a, b) => a[0] - b[0]).map(([time, values]) => ({ time, values }));
    if (!list.length) throw new Error("The European Central Bank has no yields for this period.");
    save("ecb", list);
    return { maturities: euroMaturities, days: list };
  });
}

// ---- currencies ----------------------------------------------------------------------------------

export function currencies(years: number): Promise<RateDay[]> {
  return kept(`fx:${years}`, HOUR / 2, async () => {
    const from = new Date(Date.now() - (years * 365.25 + 7) * DAY * 1000).toISOString().slice(0, 10);
    const r = await ask(`${FX}/${from}..?base=USD`, "Frankfurter");
    if (!r.ok) throw new Error("Frankfurter has no rates for this period.");
    const got = await r.json() as { rates: Record<string, Record<string, number>> };
    return Object.entries(got.rates).map(([d, rates]) => ({ time: dayOf(d), rates })).sort((a, b) => a.time - b.time);
  });
}

// ---- US figures ----------------------------------------------------------------------------------

export type Release = "cpi" | "jobs" | "ppi" | "pce" | "gdp";
type Bureau = "cpi" | "jobs" | "ppi";
export const BLS_SERIES: Record<Bureau, string[]> = {
  cpi: ["CUUR0000SA0", "CUSR0000SA0", "CUUR0000SA0L1E"], jobs: ["CES0000000001", "LNS14000000", "CES0500000003"], ppi: ["WPUFD4"] };
/** Growth and the prices of private spending come from the Bureau of Economic Analysis, through DBnomics. */
const BEA: Record<"pce" | "gdp", string[]> = { pce: ["NIPA-T20804/DPCERG-M", "NIPA-T20804/DPCCRG-M"], gdp: ["NIPA-T10101/A191RL-Q"] };

/** The newest month that must be out by now: the one before the last release of this kind. */
export function monthDue(release: Release, now: number): number | null {
  const last = officialEvents().filter((e) => e.id.startsWith(`${release}-`) && e.t <= now).pop();
  if (!last) return null;
  const d = new Date(last.t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0, 12) / 1000;
}

export function readBls(body: { status: string; message?: string[]; Results?: { series?: { data: { year: string; period: string; value: string }[] }[] } }): Point[] {
  const data = body.Results?.series?.[0]?.data;
  if (body.status !== "REQUEST_SUCCEEDED" || !data?.length)
    throw new Error(/threshold|daily/i.test((body.message ?? []).join()) ? USED_UP : "The US Bureau of Labor Statistics gave no figures.");
  return data.filter((d) => /^M(0[1-9]|1[0-2])$/.test(d.period) && d.value.trim() !== "" && Number.isFinite(Number(d.value)))
    .map((d) => ({ time: dayOf(`${d.year}-${d.period.slice(1)}`), value: Number(d.value) })).sort((a, b) => a.time - b.time);
}
const askBls = async (series: string) => readBls(await (await ask(`${BLS}/${series}`, "The US Bureau of Labor Statistics")).json());

type Figures = Record<string, Point[]>;
interface Shipped { loaded: string; months: string[]; series: Record<string, (number | null)[]>; weights: Weights }
/** Ten years of figures come with the app (scripts/us_prices.py), so the bureau is asked only for what came out later. */
const shipped = () => kept("shipped", Infinity, async () => {
  if (EDITION === "empty") throw new Error("These figures do not come with this app yet.");
  const file = (await import("./us_figures.json")).default as unknown as Shipped, [year, month] = file.months[0]!.split("-").map(Number) as [number, number];
  return { loaded: dayOf(file.loaded) * 1000, weights: file.weights, series: Object.fromEntries(Object.entries(file.series).map(([s, values]) => [s, values.flatMap((value, k) => (value === null ? [] : [{ time: Date.UTC(year, month + k, 0, 12) / 1000, value }]))])) as Figures };
});
/** Newer numbers replace older ones: the bureau corrects the past. */
const over = (old: readonly Point[] = [], fresh: readonly Point[] = []): Point[] => (fresh.length ? [...old.filter((p) => p.time < fresh[0]!.time), ...fresh] : [...old]);
const newestOf = (s: readonly Point[] | undefined): number => s?.[s.length - 1]?.time ?? 0;

/** When a release's figures were loaded from the bureau; its terms ask to name the day. */
export const loadedAt = (release: Release): number | null => { const own = store()[release]?.at; return own === undefined || release === "pce" || release === "gdp" ? shippedAt : Math.max(own, shippedAt ?? 0); };
let shippedAt: number | null = null;

const USED_UP = "The US Bureau of Labor Statistics allows 25 questions a day per connection; today's are used up. The app asks again in a while.";
/** After "used up" nothing is asked for two hours, also after a reload: asking on would break the bureau's rules. */
const PAUSE = 2 * HOUR;
const paused = (now: number) => { const p = store().pause; return !!p && now - p.at < PAUSE; };
const tried: Partial<Record<Release, number>> = {};
/** A new month is looked for at most every 20 minutes, from three hours after its release on every six hours. */
const patience = (release: Release, now: number) => { const last = officialEvents().filter((e) => e.id.startsWith(`${release}-`) && e.t <= now).pop(); return last && now - last.t < 3 * HOUR ? HOUR / 3 : 6 * HOUR; };

/** Says so when a newer month must be out that could not be loaded. */
export function lateNote(release: Release, data: Record<string, Point[]> | null | undefined): string | null {
  if (!data || release === "pce" || release === "gdp") return null;
  const now = Date.now(), due = monthDue(release, now), newest = Math.min(...BLS_SERIES[release].map((s) => newestOf(data[s])));
  return due !== null && newest < due && paused(now) ? USED_UP : null;
}

/** One release's series, oldest first. The bureau is only asked when a month must be out that neither the app nor this browser has. */
export async function figures(release: Release): Promise<Figures> {
  if (release === "pce" || release === "gdp") return kept(`bea:${release}`, 6 * HOUR, () => bea(BEA[release]));
  const now = Date.now(), base = await shipped(), have = store()[release], own = have?.data as Figures | undefined;
  shippedAt = base.loaded;
  const data = Object.fromEntries(BLS_SERIES[release].map((s) => [s, over(base.series[s], Array.isArray(own?.[s]) ? own[s] : [])])) as Figures;
  const due = monthDue(release, now), newest = Math.min(...BLS_SERIES[release].map((s) => newestOf(data[s])));
  if (due === null || newest >= due || now - Math.max(have?.at ?? 0, tried[release] ?? 0) < patience(release, now) || paused(now)) return data;
  return kept(`bls:${release}`, HOUR / 3, async () => {
    tried[release] = now;
    try {
      const got = Object.fromEntries(await Promise.all(BLS_SERIES[release].map(async (s) => [s, await askBls(s)] as const)));
      save(release, got);
      return Object.fromEntries(BLS_SERIES[release].map((s) => [s, over(data[s], got[s])]));
    } catch (e) {
      if (e instanceof Error && e.message === USED_UP) save("pause", null);
      return data; // older figures, shown with their month
    }
  });
}

/** Series of the Bureau of Economic Analysis: all months or quarters, oldest first. */
async function bea(series: string[]): Promise<Figures> {
  const once = () => ask(`https://api.db.nomics.world/v22/series?series_ids=${series.map((s) => `BEA/${s}`).join(",")}&observations=1`, "DBnomics");
  // When busy it turns questions away for a moment; the second try usually gets through.
  const r = await once().catch(() => new Promise((then) => setTimeout(then, 4000)).then(once));
  const got = readDbnomics(await r.json() as DbnomicsAnswer);
  if (!series.every((s) => got[s.split("/")[1]!]?.length)) throw new Error("DBnomics has no US growth figures at the moment.");
  return got;
}
export interface DbnomicsAnswer { series?: { docs?: { series_code: string; period: string[]; value: (number | string | null)[] }[] } }
export const readDbnomics = (a: DbnomicsAnswer): Figures => Object.fromEntries((a.series?.docs ?? []).map((d) => [d.series_code, d.period.flatMap((p, k) => { const value = d.value[k], time = dayOf(p); return typeof value === "number" && Number.isFinite(time) ? [{ time, value }] : []; })]));

// ---- oil and gas ---------------------------------------------------------------------------------

/** Weekly US energy figures: ten years come with the app (scripts/us_energy.py), the newest week through this site. */
export const energy = () => kept("energy", HOUR, async () => {
  if (EDITION === "empty") throw new Error("These figures do not come with this app yet.");
  const file = (await import("./us_energy.json")).default as unknown as EnergyFile, own = (store().energy?.data ?? {}) as Weekly, base = addWeeks(readEnergy(file), own);
  try {
    const r = await ask("/feeds/energy.json", "The US energy agency");
    if (!r.ok) throw new Error("The US energy agency's newest week could not be loaded.");
    const fresh = weeksOf(await r.json() as EnergyWeekAnswer), first = dayOf(file.first) + (Object.values(file.series)[0]!.length - 1) * 7 * DAY;
    // Weeks that the app does not have yet are remembered, so that none is missing next time.
    const keep = Object.fromEntries(Object.entries(addWeeks(own, fresh)).map(([s, p]) => [s, p.filter((q) => q.time > first)]).concat(Object.entries(fresh).filter(([s]) => !own[s]).map(([s, p]) => [s, p.filter((q) => q.time > first)])));
    save("energy", keep);
    return { weekly: addWeeks(base, fresh), problem: null as string | null };
  } catch (e) {
    return { weekly: base, problem: `${e instanceof Error ? e.message : String(e)} Shown is what came with the app.` as string | null };
  }
});

// ---- the parts of inflation ----------------------------------------------------------------------

/** What is asked for a new month: first the changes over a year, on another day those over a month. */
const PART_SERIES = [...PARTS.map((p) => measured(p.id)), ...PARTS.map((p) => adjusted(p.id))];
/** Of the bureau's 25 questions a day, the seven figures above need up to seven. */
const PART_QUESTIONS = PARTS.length;
export interface PriceParts { series: Figures; weights: Weights; loaded: number }
/** Index numbers of every part of consumer prices, with the headline. */
export async function priceParts(): Promise<PriceParts> {
  const now = Date.now(), base = await shipped(), all = await figures("cpi"), have = store().parts, own = (have?.data ?? {}) as Figures;
  const join = (o: Figures): PriceParts => ({ series: { ...Object.fromEntries(PART_SERIES.map((s) => [s, over(base.series[s], o[s])])), ...all }, weights: base.weights, loaded: Math.max(base.loaded, have?.at ?? 0) });
  const ready = join(own), month = newestOf(all.CUUR0000SA0), missing = PART_SERIES.filter((s) => newestOf(ready.series[s]) < month).slice(0, PART_QUESTIONS);
  if (!missing.length || paused(now) || (have && now - have.at < 20 * HOUR)) return ready;
  return kept("bls:parts", 20 * HOUR, async () => {
    try {
      const got = Object.fromEntries(await Promise.all(missing.map(async (s) => [s, (await askBls(s)).filter((p) => p.time > newestOf(base.series[s]) - 400 * DAY)] as const)));
      save("parts", { ...own, ...got });
      return join({ ...own, ...got });
    } catch (e) {
      if (e instanceof Error && e.message === USED_UP) save("pause", null);
      return ready;
    }
  });
}
