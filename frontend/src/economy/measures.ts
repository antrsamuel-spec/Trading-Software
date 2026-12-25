/** What the economy pages calculate (D-126). Pure functions; times are seconds (noon UTC of the day a value belongs to). */
export interface Point { time: number; value: number }
export const DAY = 86_400;

/** "2026-12-10", "2026-11" (the month's last day) or "2026-Q2" (the quarter's last day) -> noon UTC in seconds. */
export function dayOf(text: string): number {
  const q = /^(\d{4})-Q([1-4])$/.exec(text), m = /^(\d{4})-(\d{2})$/.exec(text);
  if (q) return Date.UTC(+q[1]!, +q[2]! * 3, 0, 12) / 1000;
  if (m) return Date.UTC(+m[1]!, +m[2]!, 0, 12) / 1000;
  return Date.parse(`${text}T12:00:00Z`) / 1000;
}

const day = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
const month = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short", year: "numeric" });
export const dayText = (t: number): string => day.format(t * 1000);
export const monthText = (t: number): string => month.format(t * 1000);
export const quarterText = (t: number): string => { const d = new Date(t * 1000); return `Q${Math.floor(d.getUTCMonth() / 3) + 1} ${d.getUTCFullYear()}`; };

/** The newest value that existed at `t`. */
export function valueAt(series: readonly Point[], t: number): Point | null {
  let lo = 0, hi = series.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (series[mid]!.time <= t) lo = mid + 1; else hi = mid; }
  return lo ? series[lo - 1]! : null;
}

export interface Step { time: number; from: number; to: number }
/** Every day on which a rate changed, oldest first. */
export function steps(series: readonly Point[]): Step[] {
  const out: Step[] = [];
  for (let i = 1; i < series.length; i++) {
    const from = series[i - 1]!.value, to = series[i]!.value;
    if (Math.abs(to - from) > 1e-9) out.push({ time: series[i]!.time, from, to });
  }
  return out;
}

const monthNo = (t: number) => { const d = new Date(t * 1000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export type How = "level" | "year" | "month" | "difference";
/**
 * Turns index numbers into what is reported: change over a year or a month in percent, or the difference to the month
 * before. A month whose comparison month was never published is left out, not guessed.
 */
export function derive(series: readonly Point[], how: How): Point[] {
  if (how === "level") return [...series];
  const by = new Map(series.map((p) => [monthNo(p.time), p.value])), back = how === "year" ? 12 : 1;
  return series.flatMap((p) => {
    const before = by.get(monthNo(p.time) - back);
    return before === undefined || (how !== "difference" && before <= 0) ? [] : [{ time: p.time, value: how === "difference" ? p.value - before : (p.value / before - 1) * 100 }];
  });
}

// ---- yield curves --------------------------------------------------------------------------------

export interface Maturity { years: number; label: string }
export interface CurveDay { time: number; values: (number | null)[] }
/** Days oldest first; `values` in the order of `maturities`. */
export interface Curve { maturities: Maturity[]; days: CurveDay[] }

export const curveAt = (c: Curve, t: number): CurveDay | null => { for (let i = c.days.length - 1; i >= 0; i--) if (c.days[i]!.time <= t) return c.days[i]!; return null; };
export function yieldOf(c: Curve, d: CurveDay | null, years: number): number | null {
  const i = c.maturities.findIndex((m) => Math.abs(m.years - years) < 0.01);
  return d && i >= 0 ? d.values[i] ?? null : null;
}
/** Long minus short yield, day by day, in percentage points. */
export function spread(c: Curve, long: number, short: number): Point[] {
  return c.days.flatMap((d) => { const a = yieldOf(c, d, long), b = yieldOf(c, d, short); return a === null || b === null ? [] : [{ time: d.time, value: a - b }]; });
}

/** "1.5 Month", "3 Mo", "10 Yr" -> years. */
export function maturity(label: string): Maturity | null {
  const m = /^([\d.]+)\s*(Mo|Month|Yr)/i.exec(label.trim());
  if (!m) return null;
  const n = Number(m[1]), year = /yr/i.test(m[2]!);
  return { years: year ? n : n / 12, label: year ? `${n}Y` : `${n}M` };
}

/** The New York Fed's table of the overnight rate: the middle of the Fed's range on each day, oldest first. */
export function readFedRate(text: string): Point[] {
  const [head, ...rows] = text.trim().split(/\r?\n/), names = (head ?? "").split(","), low = names.indexOf("Target Rate From (%)"), high = names.indexOf("Target Rate To (%)");
  if (low < 0 || high < 0) return [];
  return rows.flatMap((r) => {
    const c = r.split(","), d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(c[0]!), a = Number(c[low]), b = Number(c[high]);
    return d && c[high] && Number.isFinite(a) && Number.isFinite(b) ? [{ time: dayOf(`${d[3]}-${d[1]}-${d[2]}`), value: (a + b) / 2 }] : [];
  }).sort((x, y) => x.time - y.time);
}

/** The US Treasury's file for a year, newest day first in the file. */
export function readTreasury(text: string): Curve {
  const [head, ...rows] = text.trim().split(/\r?\n/), names = (head ?? "").split(",").slice(1).map((n) => maturity(n.replace(/"/g, "")));
  const keep = names.flatMap((m, i) => (m ? [i] : []));
  const days = rows.flatMap((r) => {
    const cells = r.split(","), d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(cells[0]!.replace(/"/g, ""));
    return d ? [{ time: dayOf(`${d[3]}-${d[1]}-${d[2]}`), values: keep.map((i) => { const v = cells[i + 1]?.trim(); return v && Number.isFinite(Number(v)) ? Number(v) : null; }) }] : [];
  });
  return { maturities: keep.map((i) => names[i]!), days: days.sort((a, b) => a.time - b.time) };
}

/** Joins years; a maturity that one of them lacks is empty there. */
export function joinCurves(list: readonly Curve[]): Curve {
  const maturities = [...new Map(list.flatMap((c) => c.maturities).map((m) => [m.label, m])).values()].sort((a, b) => a.years - b.years);
  return { maturities, days: list.flatMap((c) => {
    const at = maturities.map((m) => c.maturities.findIndex((x) => x.label === m.label));
    return c.days.map((d) => ({ time: d.time, values: at.map((i) => (i < 0 ? null : d.values[i]!)) }));
  }).sort((a, b) => a.time - b.time) };
}

// ---- currencies ----------------------------------------------------------------------------------

/** Units of each currency per US dollar, one entry per banking day, oldest first. */
export interface RateDay { time: number; rates: Record<string, number> }
/** How many `quote` one `base` buys. */
export function cross(d: RateDay | null | undefined, base: string, quote: string): number | null {
  const of = (x: string) => (x === "USD" ? 1 : d?.rates[x]);
  const a = of(base), b = of(quote);
  return d && a && b ? b / a : null;
}
export const ratesAt = (days: readonly RateDay[], t: number): RateDay | null => { for (let i = days.length - 1; i >= 0; i--) if (days[i]!.time <= t) return days[i]!; return null; };
/** Change of `base` against `quote` between two days: above zero, `base` got stronger. */
export function crossChange(from: RateDay | null, to: RateDay | null, base: string, quote: string): number | null {
  const a = cross(from, base, quote), b = cross(to, base, quote);
  return a && b ? b / a - 1 : null;
}
