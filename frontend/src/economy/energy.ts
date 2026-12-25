/** US oil and gas by week (D-144): the history that ships with the app joined with the newest week, and what is usual for the season. */
import { DAY, dayOf, type Point } from "./measures";

export interface Flow { id: string; name: string; group: "Stocks" | "Flows" | "Price"; unit: string; /** Published numbers are divided by this. */ per: number; digits: number; about: string }
export const FLOWS: Flow[] = [
  { id: "WCESTUS1", name: "Crude oil", group: "Stocks", unit: "million barrels", per: 1000, digits: 1, about: "What companies have in storage, without the government's reserve. Falling stocks mean that more is used than comes in." },
  { id: "W_EPC0_SAX_YCUOK_MBBL", name: "Crude oil at Cushing", group: "Stocks", unit: "million barrels", per: 1000, digits: 1, about: "The town in Oklahoma where futures on American oil are delivered. When its tanks run low, prices react quickly." },
  { id: "WGTSTUS1", name: "Petrol", group: "Stocks", unit: "million barrels", per: 1000, digits: 1, about: "Gasoline in storage. It is built up in winter and used in the summer driving season." },
  { id: "WDISTUS1", name: "Diesel and heating oil", group: "Stocks", unit: "million barrels", per: 1000, digits: 1, about: "Distillates: fuel for trucks, ships, farms and heating. Low stocks before winter are watched closely." },
  { id: "WCSSTUS1", name: "Government reserve", group: "Stocks", unit: "million barrels", per: 1000, digits: 1, about: "The Strategic Petroleum Reserve in salt caverns on the Gulf coast. The government sells from it in emergencies." },
  { id: "NW2_EPG0_SWO_R48_BCF", name: "Natural gas", group: "Stocks", unit: "billion cubic feet", per: 1, digits: 0, about: "Gas under the ground in the 48 states: filled from April to October, used in winter." },
  { id: "WCRFPUS2", name: "Oil production", group: "Flows", unit: "million barrels a day", per: 1000, digits: 2, about: "What American wells produce. Moves slowly." },
  { id: "WCRIMUS2", name: "Oil imports", group: "Flows", unit: "million barrels a day", per: 1000, digits: 2, about: "Jumps from week to week, because a few ships more or less change a lot." },
  { id: "WCREXUS2", name: "Oil exports", group: "Flows", unit: "million barrels a day", per: 1000, digits: 2, about: "Also jumps from week to week." },
  { id: "WCRRIUS2", name: "Oil going into refineries", group: "Flows", unit: "million barrels a day", per: 1000, digits: 2, about: "The refineries' appetite. Low in spring and autumn, when they are repaired." },
  { id: "WPULEUS3", name: "Refinery use", group: "Flows", unit: "percent", per: 1, digits: 1, about: "How much of the refineries' capacity is running." },
  { id: "WRPUPUS2", name: "Fuel delivered", group: "Flows", unit: "million barrels a day", per: 1000, digits: 2, about: "All oil products that left refineries, tanks and ports for customers at home: the usual measure of demand." },
  { id: "RWTC", name: "Oil price (WTI)", group: "Price", unit: "dollars a barrel", per: 1, digits: 2, about: "Average of the week's spot prices at Cushing. Comes with the app, so it can be some weeks old." },
];

export interface EnergyFile { loaded: string; first: string; series: Record<string, (number | null)[]> }
export interface EnergyWeekAnswer { oil: { week: string; released: string; values: Record<string, number> } | null; gas: { weeks: Record<string, number> } | null }
export type Weekly = Record<string, Point[]>;
const WEEK = 7 * DAY, GAS = "NW2_EPG0_SWO_R48_BCF";

/** The file's rows as points; time is noon of the Friday on which a week ends. */
export function readEnergy(file: EnergyFile): Weekly {
  const first = dayOf(file.first);
  return Object.fromEntries(Object.entries(file.series).map(([s, v]) => [s, v.flatMap((value, k) => (value === null ? [] : [{ time: first + k * WEEK, value }]))]));
}
/** Adds weeks that came later; a week that is there already is replaced, because numbers are corrected. */
export function addWeeks(all: Weekly, more: Weekly): Weekly {
  return Object.fromEntries(Object.entries(all).map(([s, old]) => { const by = new Map([...old, ...(more[s] ?? [])].map((p) => [p.time, p])); return [s, [...by.values()].sort((a, b) => a.time - b.time)]; }));
}
export function weeksOf(a: EnergyWeekAnswer): Weekly {
  const out: Weekly = {};
  if (a.oil) for (const [s, value] of Object.entries(a.oil.values)) out[s] = [{ time: dayOf(a.oil.week), value }];
  if (a.gas) out[GAS] = Object.entries(a.gas.weeks).map(([d, value]) => ({ time: dayOf(d), value })).sort((x, y) => x.time - y.time);
  return out;
}

export interface Season { low: number; high: number; mean: number }
/** Lowest, highest and average on the same day of the year in the five years before; null unless at least four of them are known. */
export function seasonAt(s: readonly Point[], t: number): Season | null {
  const origin = s[0]?.time ?? 0, by = new Map(s.map((p) => [Math.round((p.time - origin) / WEEK), p.value])), v: number[] = [];
  for (let k = 1; k <= 5; k++) {
    // The same day of the year usually lies between two weeks.
    const at = (t - k * 365.25 * DAY - origin) / WEEK, low = Math.floor(at), a = by.get(low), b = by.get(low + 1);
    if (a !== undefined && b !== undefined) v.push(a + (b - a) * (at - low));
  }
  return v.length < 4 ? null : { low: Math.min(...v), high: Math.max(...v), mean: v.reduce((a, b) => a + b, 0) / v.length };
}
export interface BandRow { /** 0 to 1: how much of the year is over. */ at: number; time: number; season: Season | null; now: number | null; before: number | null }
/** The year of the newest week, week by week: what is usual, this year and the year before. */
export function yearOf(s: readonly Point[]): { year: number; rows: BandRow[] } | null {
  const last = s[s.length - 1];
  if (!last) return null;
  const year = new Date(last.time * 1000).getUTCFullYear(), from = Date.UTC(year, 0, 1) / 1000, span = Date.UTC(year + 1, 0, 1) / 1000 - from, by = new Map(s.map((p) => [Math.round(p.time / WEEK), p.value]));
  const rows: BandRow[] = [];
  let first = last.time;
  while (first - WEEK >= from) first -= WEEK;
  for (let t = first; t < from + span; t += WEEK) rows.push({ at: (t - from) / span, time: t, season: seasonAt(s, t), now: t > last.time ? null : by.get(Math.round(t / WEEK)) ?? null, before: by.get(Math.round((t - 364 * DAY) / WEEK)) ?? null });
  return { year, rows };
}
/** Weeks that are missing before the newest one. */
export const gapBefore = (s: readonly Point[]): number => { const n = s.length; return n < 2 ? 0 : Math.round((s[n - 1]!.time - s[n - 2]!.time) / WEEK) - 1; };
