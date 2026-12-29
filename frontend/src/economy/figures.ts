/** US economic figures as they are reported, and the result of a past calendar event (D-126). */
import type { CalEvent } from "../calendar/events";
import { DAY, derive, monthText, quarterText, steps, valueAt, type How, type Point } from "./measures";
import type { Release } from "./sources";

export interface Figure { id: string; name: string; release: Release; series: string; how: How; unit: "%" | "jobs"; digits: number; quarterly?: boolean; about: string }
export const FIGURES: Figure[] = [
  { id: "CPI", name: "Consumer prices, over a year", release: "cpi", series: "CUUR0000SA0", how: "year", unit: "%", digits: 1, about: "Inflation as it is reported in the news: what shops charge, compared with a year before." },
  { id: "CPIM", name: "Consumer prices, over a month", release: "cpi", series: "CUSR0000SA0", how: "month", unit: "%", digits: 1, about: "The newest month alone, adjusted for the season. It shows a turn earlier than the yearly figure, but jumps more." },
  { id: "CORE", name: "Core consumer prices, over a year", release: "cpi", series: "CUUR0000SA0L1E", how: "year", unit: "%", digits: 1, about: "Without food and energy, which jump around. The central bank watches it to see the lasting trend." },
  { id: "PCE", name: "Prices of private spending, over a year", release: "pce", series: "DPCERG-M", how: "year", unit: "%", digits: 1, about: "Inflation as the Fed measures it: its goal is 2 % a year. It follows what people really buy and usually runs a little lower." },
  { id: "PCEC", name: "Core prices of private spending, over a year", release: "pce", series: "DPCCRG-M", how: "year", unit: "%", digits: 1, about: "The same without food and energy: the number that the Fed talks about most." },
  { id: "GDP", name: "Growth of the economy, annual pace", release: "gdp", series: "A191RL-Q", how: "level", unit: "%", digits: 1, quarterly: true, about: "How much more the country produced than in the quarter before, after inflation, written as if it went on for a year. The first estimate is corrected twice." },
  { id: "PPI", name: "Producer prices, over a year", release: "ppi", series: "WPUFD4", how: "year", unit: "%", digits: 1, about: "What companies charge. It can hint at where shop prices go. Revised for four months." },
  { id: "JOBS", name: "New jobs in the month", release: "jobs", series: "CES0000000001", how: "difference", unit: "jobs", digits: 0, about: "Jobs added outside farming. The two months before are often revised by a lot." },
  { id: "UNEMP", name: "Unemployment", release: "jobs", series: "LNS14000000", how: "level", unit: "%", digits: 1, about: "Share of people who want to work and have no job." },
  { id: "WAGES", name: "Hourly pay, over a year", release: "jobs", series: "CES0500000003", how: "year", unit: "%", digits: 1, about: "How fast pay rises. Fast rises can keep inflation up." },
];
export const figureValues = (f: Figure, got: Record<string, Point[]>): Point[] => derive(got[f.series] ?? [], f.how);

/** "Nov 2026" or "Q3 2026". */
export const periodText = (f: Figure, t: number): string => (f.quarterly ? quarterText(t) : monthText(t));

/** The figure before this one, and its month if that is not simply the month before (some were never published). */
export function earlier(s: readonly Point[], i: number, quarterly = false): { value: number; month: string | null } | null {
  const p = s[i], q = s[i - 1];
  return p && q ? { value: q.value, month: p.time - q.time > (quarterly ? 95 : 32) * DAY ? monthText(q.time) : null } : null;
}

/** "2.7 %", "+64,000". Job figures come in thousands. */
export function figureText(f: Figure, v: number | null | undefined): string {
  if (v == null) return "–";
  if (f.unit === "jobs") return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(Math.round(v * 1000)).toLocaleString("en-US")}`;
  return `${v.toFixed(f.digits).replace("-", "−").replace(/^−(0(\.0+)?)$/, "$1")} %`;
}

export interface Compared { name: string; previous: string; actual: string | null; /** Which period "previous" is, when the release is still to come. */ month: string | null }
/**
 * Previous and actual of a release, side by side (brief item 28). Before the release, the newest figure is the previous one.
 * There is no forecast: no free source found whose terms allow showing the expected figures.
 */
export function sideBySide(e: CalEvent, known: Known, now: number): Compared[] {
  const [kind] = e.id.split("-") as [Release];
  const got = known.figures[kind];
  if (!got) return [];
  const at = new Date(e.t), period = Date.UTC(at.getUTCFullYear(), kind === "gdp" ? Math.floor(at.getUTCMonth() / 3) * 3 : at.getUTCMonth(), 0, 12) / 1000;
  return FIGURES.filter((f) => f.release === kind && f.id !== "WAGES").flatMap((f): Compared[] => {
    const s = figureValues(f, got);
    if (e.t > now) {
      const last = s[s.length - 1];
      return last ? [{ name: f.name, previous: figureText(f, last.value), actual: null, month: periodText(f, last.time) }] : [];
    }
    const i = s.findIndex((p) => p.time === period), old = earlier(s, i, f.quarterly);
    return i < 0 || !old ? [] : [{ name: f.name, previous: figureText(f, old.value), actual: figureText(f, s[i]!.value), month: old.month }];
  });
}

/** Why a past event has no result here. */
export const noResult = (id: string): string => (/^(cpi|jobs|ppi|pce|gdp|fomc-\d|ecb|boe|boj)/.test(id) ? "not in yet" : "");

export interface Known { figures: Partial<Record<Release, Record<string, Point[]>>>; rates: ReadonlyMap<string, Point[]> | null }

const BANKS: Record<string, string> = { fomc: "US", ecb: "XM", boe: "GB", boj: "JP" };
export const rateText = (v: number): string => `${v.toFixed(3).replace(/0$/, "")} %`;

/**
 * What came out at a past event; null if it is not known (yet). A central bank's new rate often starts some days after
 * the decision, so "unchanged" is only said once ten days have passed.
 */
export function resultOf(e: CalEvent, known: Known, now: number): string | null {
  const [kind] = e.id.split("-") as [string];
  if (e.t > now) return null;
  const at = new Date(e.t);
  if (kind === "cpi" || kind === "jobs" || kind === "ppi" || kind === "pce" || kind === "gdp") {
    const got = known.figures[kind];
    if (!got) return null;
    // The month, or for growth the quarter, that ended before the event.
    const time = Date.UTC(at.getUTCFullYear(), kind === "gdp" ? Math.floor(at.getUTCMonth() / 3) * 3 : at.getUTCMonth(), 0, 12) / 1000;
    const parts = FIGURES.filter((f) => f.release === kind && f.id !== "WAGES").flatMap((f) => {
      const s = figureValues(f, got), i = s.findIndex((p) => p.time === time), old = earlier(s, i, f.quarterly);
      return i < 0 ? [] : [`${f.name.toLowerCase()}: ${figureText(f, s[i]!.value)}${old ? ` (${old.month ?? "before"}: ${figureText(f, old.value)})` : ""}`];
    });
    return parts.length ? parts.join(" · ") + (kind === "gdp" ? ", newest estimate" : "") : null;
  }
  const area = BANKS[kind], series = area ? known.rates?.get(area) : undefined;
  if (!series?.length) return null;
  const middle = area === "US" ? " (middle of the Fed's range)" : "";
  const day = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), 12) / 1000;
  const before = valueAt(series, day - DAY), change = steps(series).find((s) => s.time >= day && s.time <= day + 10 * DAY);
  if (change) return `key rate ${change.to > change.from ? "raised" : "cut"} from ${rateText(change.from)} to ${rateText(change.to)}${middle}`;
  return before && series[series.length - 1]!.time >= day + 10 * DAY ? `key rate unchanged at ${rateText(before.value)}${middle}` : null;
}
