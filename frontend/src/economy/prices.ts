/** What US inflation is made of (D-144): weights, changes and what each part adds to the total. Pure functions. */
import type { Point } from "./measures";

export interface Part { id: string; name: string; /** One of the four groups that make up everything. */ main?: boolean; about: string }
export const PARTS: Part[] = [
  { id: "SAF1", name: "Food", main: true, about: "Everything that people eat." },
  { id: "SAF11", name: "Food at home", about: "What supermarkets charge." },
  { id: "SEFV", name: "Eating out", about: "Restaurants and canteens. Moves with wages." },
  { id: "SA0E", name: "Energy", main: true, about: "Fuel, heating and electricity. Jumps with the price of oil and gas." },
  { id: "SETB01", name: "Petrol", about: "Gasoline at the pump. The fastest link between the oil price and inflation." },
  { id: "SEHF01", name: "Electricity", about: "What households pay for power." },
  { id: "SACL1E", name: "Goods", main: true, about: "Goods without food and energy: cars, clothes, furniture. Sensitive to trade and exchange rates." },
  { id: "SETA01", name: "New cars", about: "Part of goods." },
  { id: "SETA02", name: "Used cars", about: "Part of goods. Jumped by almost half in 2021." },
  { id: "SAA", name: "Clothing", about: "Part of goods." },
  { id: "SASLE", name: "Services", main: true, about: "Services without energy: rents, doctors, insurance. Moves slowly and is hard to bring down." },
  { id: "SAH1", name: "Housing", about: "Rents, and what owners would pay to rent their own home. The largest part; follows new rents about a year later." },
  { id: "SAM2", name: "Medical services", about: "Doctors, hospitals and health insurance." },
  { id: "SAS4", name: "Transport services", about: "Car insurance, repairs and flights." },
];
export const MAIN = PARTS.filter((p) => p.main);
/** Series of the bureau: as measured (for changes over a year) and adjusted for the season (for changes over a month). */
export const measured = (part: string): string => `CUUR0000${part}`;
export const adjusted = (part: string): string => `CUSR0000${part}`;
const ALL = measured("SA0");

/** Months counted from year zero. */
export const monthOf = (time: number): number => { const d = new Date(time * 1000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export type Index = Map<number, number>;
export const indexOf = (s: readonly Point[] | undefined): Index => new Map((s ?? []).map((p) => [monthOf(p.time), p.value]));

/** Percent of everything, per part, in a December: "2025-12" -> { SAF1: 13.7, … }. */
export type Weights = Record<string, Record<string, number>>;
/** A part's weight in month `m`: the newest known December's, moved on with the prices. Null if a number is missing. */
export function weightAt(weights: Weights, index: (series: string) => Index, part: string, m: number): number | null {
  for (let y = Math.floor(m / 12); y > Math.floor(m / 12) - 4; y--) {
    const dec = y * 12 - 1, w = weights[`${y - 1}-12`]?.[part];
    if (w === undefined || dec > m) continue;
    const own = index(measured(part)), all = index(ALL), a = own.get(m), b = own.get(dec), c = all.get(m), d = all.get(dec);
    return a && b && c && d ? w * (a / b) / (c / d) : null;
  }
  return null;
}

/**
 * Percentage points that a part adds to the change of all prices over twelve months. New weights start each January, so the way goes
 * in two steps, to December and on from there; this way the four groups add up to the total exactly.
 */
export function addsAt(weights: Weights, index: (series: string) => Index, part: string, m: number): number | null {
  const from = m - 12, dec = Math.floor(m / 12) * 12 - 1, own = index(measured(part)), all = index(ALL);
  const a = own.get(from), b = own.get(dec), c = own.get(m), before = all.get(from), then = all.get(dec);
  const first = weightAt(weights, index, part, from), second = weights[`${Math.floor(m / 12) - 1}-12`]?.[part] ?? weightAt(weights, index, part, dec);
  if (!a || !b || !c || !before || !then || first === null || second === null) return null;
  return first * (b / a - 1) + second * (c / b - 1) * (then / before);
}

const change = (i: Index, m: number, back: number): number | null => { const a = i.get(m), b = i.get(m - back); return a && b ? (a / b - 1) * 100 : null; };
/** The change over a year of the month before, or of the last month with one. */
const before = (i: Index, m: number): PartRow["yearBefore"] => { for (const month of [m - 1, m - 2, m - 3]) { const value = change(i, month, 12); if (value !== null) return { value, month }; } return null; };
export interface PartRow { part: Part; weight: number | null; /** Oldest first. */ months: (number | null)[]; year: number | null; yearBefore: { value: number; month: number } | null; adds: number | null }
export interface PartTable { month: number; monthly: number | null; rows: PartRow[]; total: { months: (number | null)[]; year: number | null; yearBefore: PartRow["yearBefore"] } }
/** Every part in the newest month that the total has. `monthly`: newest month of the values adjusted for the season. */
export function partTable(series: Record<string, Point[]>, weights: Weights, months = 13): PartTable | null {
  const maps = new Map<string, Index>(), index = (s: string) => { let i = maps.get(s); if (!i) maps.set(s, i = indexOf(series[s])); return i; };
  const m = Math.max(...index(ALL).keys(), 0);
  if (!m) return null;
  const row = (id: string) => ({ months: Array.from({ length: months }, (_, k) => change(index(adjusted(id)), m - months + 1 + k, 1)), year: change(index(measured(id)), m, 12), yearBefore: before(index(measured(id)), m) });
  const last = Math.max(...PARTS.map((p) => Math.max(...index(adjusted(p.id)).keys(), 0)));
  return { month: m, monthly: last || null, total: row("SA0"), rows: PARTS.map((part) => ({ part, ...row(part.id), weight: weightAt(weights, index, part.id, m), adds: addsAt(weights, index, part.id, m) })) };
}
export interface AddsMonth { month: number; total: number; parts: number[] }
/** What the four groups add to inflation, month by month, oldest first; months with a gap are left out. */
export function addsOver(series: Record<string, Point[]>, weights: Weights, most: number): AddsMonth[] {
  const maps = new Map<string, Index>(), index = (s: string) => { let i = maps.get(s); if (!i) maps.set(s, i = indexOf(series[s])); return i; };
  return [...index(ALL).keys()].sort((a, b) => a - b).slice(-most).flatMap((m) => {
    const total = change(index(ALL), m, 12), parts = MAIN.map((p) => addsAt(weights, index, p.id, m));
    return total === null || parts.some((p) => p === null) ? [] : [{ month: m, total, parts: parts as number[] }];
  });
}

export interface Usual { mean: number; low: number; high: number; /** How many usual swings away from the average the newest value is. */ score: number | null; count: number }
/** The newest value against the last `years` years. */
export function usualOf(s: readonly Point[], years = 5): Usual | null {
  const last = s[s.length - 1];
  if (!last) return null;
  const v = s.filter((p) => p.time > last.time - years * 365.25 * 86_400).map((p) => p.value);
  if (v.length < 8) return null;
  const mean = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (v.length - 1));
  return { mean, low: Math.min(...v), high: Math.max(...v), score: sd > 1e-9 ? (last.value - mean) / sd : null, count: v.length };
}
