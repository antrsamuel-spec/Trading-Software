/**
 * Official economic data (D-126), asked by this browser itself: central-bank rates, inflation, debt and currency
 * strength from the BIS, the euro curve from the ECB, reference exchange rates from Frankfurter (the ECB's), US figures
 * from the Bureau of Labor Statistics. US Treasury yields come through this site, because the Treasury does not let
 * other pages read its file.
 */
import { officialEvents } from "../calendar/events";
import { DAY, dayOf, joinCurves, readTreasury, type Curve, type Point, type RateDay } from "./measures";

const BIS = "https://stats.bis.org/api/v1/data", ECB = "https://data-api.ecb.europa.eu/service/data", FX = "https://api.frankfurter.dev/v1",
  BLS = "https://api.bls.gov/publicAPI/v1/timeseries/data";
const HOUR = 3_600_000;

async function ask(url: string, who: string): Promise<Response> {
  let r: Response;
  try { r = await fetch(url); } catch { throw new Error(`${who} could not be reached.`); }
  if (r.status === 429) throw new Error(`${who} asks for a pause. Try again in a few minutes.`);
  if (!r.ok && r.status !== 404) throw new Error(`${who} answered with an error (${r.status}).`);
  return r;
}

// ---- kept answers --------------------------------------------------------------------------------

const memory = new Map<string, { at: number; data: Promise<unknown> }>();
/** The same question is asked once per `age`; a failed answer is not kept. */
function kept<T>(key: string, age: number, load: () => Promise<T>): Promise<T> {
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

/** A BIS table; no such series (404) is an empty table. */
const bis = (path: string, by: string, age = 2 * HOUR) => kept(`bis:${path}:${by}`, age, async () => {
  const r = await ask(`${BIS}/${path}&format=csv&detail=dataonly`, "The BIS");
  return r.status === 404 ? new Map<string, Point[]>() : bySeries(rows(await r.text()), by);
});
const since = (years: number) => `${new Date().getUTCFullYear() - years}-${String(new Date().getUTCMonth() + 1).padStart(2, "0")}`;

/** Key rates of every central bank, day by day for three years. */
export const allRates = () => bis(`WS_CBPOL/D?startPeriod=${since(3)}-01`, "REF_AREA");
/** Newest yearly inflation of every country. */
export const allInflation = () => bis("WS_LONG_CPI/M..771?lastNObservations=3", "REF_AREA");
/** Each currency against those of its trading partners, day by day for a year and a bit (the same values as on the country's page). */
export const allStrength = () => bis(`WS_EER/D.N.B?startPeriod=${new Date(Date.now() - 400 * DAY * 1000).toISOString().slice(0, 10)}`, "REF_AREA");

const one = (m: Map<string, Point[]>, key: string) => m.get(key) ?? [];
export const rateOf = async (area: string, years: number) => one(await bis(`WS_CBPOL/D.${area}?startPeriod=${since(years)}-01`, "REF_AREA"), area);
export const inflationOf = async (area: string, years: number) => one(await bis(`WS_LONG_CPI/M.${area}.771?startPeriod=${since(years)}`, "REF_AREA"), area);
export const strengthOf = async (area: string, years: number) => one(await bis(`WS_EER/D.N.B.${area}?startPeriod=${since(years)}-01`, "REF_AREA"), area);
/** Debt of the government ("G") and of households ("H") in percent of a year's output. */
export const debtOf = (area: string) => bis(`WS_TC/Q.${area}.G+H.A.M.770.A?lastNObservations=5`, "TC_BORROWERS");
/** Yearly change of house prices after inflation. */
export const housesOf = async (area: string) => one(await bis(`WS_SPP/Q.${area}.R.771?lastNObservations=1`, "REF_AREA"), area);

// ---- yield curves --------------------------------------------------------------------------------

export async function usCurve(): Promise<Curve> {
  return kept("treasury", HOUR / 2, async () => {
    const now = new Date().getUTCFullYear();
    const years = await Promise.all([now - 1, now].map(async (y) => {
      const r = await ask(`/feeds/treasury/${y}.csv`, "The US Treasury");
      const text = r.ok ? await r.text() : "";
      // In the first days of January the new file may not exist yet.
      if (!text.startsWith("Date,")) { if (y === now) return null; throw new Error("The US Treasury's yields could not be read."); }
      return readTreasury(text);
    }));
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

export type Release = "cpi" | "jobs" | "ppi";
export const BLS_SERIES: Record<Release, string[]> = {
  cpi: ["CUUR0000SA0", "CUSR0000SA0", "CUUR0000SA0L1E"], jobs: ["CES0000000001", "LNS14000000", "CES0500000003"], ppi: ["WPUFD4"] };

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

/** When a release's figures were loaded from the bureau; its terms ask to name the day. */
export const loadedAt = (release: Release): number | null => store()[release]?.at ?? null;

const USED_UP = "The US Bureau of Labor Statistics allows 25 questions a day per connection; today's are used up. The app asks again in a while.";
/** After "used up" nothing is asked for two hours, also after a reload: asking on would break the bureau's rules. */
const PAUSE = 2 * HOUR;
const tried: Partial<Record<Release, number>> = {};
type Figures = Record<string, Point[]>;
/**
 * One release's series. The bureau answers 25 questions a day, so answers are kept in this browser for three days and
 * asked again early only when a newer month must be out: then at most every 20 minutes, after three hours every six hours.
 */
export async function figures(release: Release): Promise<Figures> {
  const now = Date.now(), have = store()[release], data = have?.data as Figures | undefined;
  const complete = data && BLS_SERIES[release].every((s) => Array.isArray(data[s]) && data[s]!.length);
  if (complete && now - have!.at < 72 * HOUR) {
    const due = monthDue(release, now), newest = Math.min(...BLS_SERIES[release].map((s) => data[s]![data[s]!.length - 1]!.time));
    const last = officialEvents().filter((e) => e.id.startsWith(`${release}-`) && e.t <= now).pop(), wait = last && now - last.t < 3 * HOUR ? HOUR / 3 : 6 * HOUR;
    if (due === null || newest >= due || now - Math.max(have!.at, tried[release] ?? 0) < wait) return data;
  }
  const pause = store().pause;
  if (pause && now - pause.at < PAUSE) { if (complete) return data; throw new Error(USED_UP); }
  return kept(`bls:${release}`, HOUR / 3, async () => {
    tried[release] = now;
    try {
      const got = Object.fromEntries(await Promise.all(BLS_SERIES[release].map(async (s) => [s, readBls(await (await ask(`${BLS}/${s}`, "The US Bureau of Labor Statistics")).json())] as const)));
      save(release, got);
      return got;
    } catch (e) {
      if (e instanceof Error && e.message === USED_UP) save("pause", null);
      if (complete) return data; // older figures, shown with their month
      throw e;
    }
  });
}
