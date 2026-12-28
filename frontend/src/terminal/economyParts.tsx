/** Parts shared by the economy screens (D-126, D-144). */
import { countdown, officialEvents } from "../calendar/events";
import type { Country } from "../economy/countries";
import type { Moves } from "../economy/curves";
import { DAY, dayOf, dayText, valueAt, type Point } from "../economy/measures";
import { copyOf } from "../economy/sources";
import { side } from "./parts";

export const HOUR = 3_600_000;
export const last = (s: readonly Point[] | null | undefined): Point | null => (s?.length ? s[s.length - 1]! : null);
/** The sign belongs to the rounded number: no "−0.0". */
export const signed = (v: number, digits = 2, plus = "+"): string => { const t = Math.abs(v).toFixed(digits); return `${Number(t) === 0 ? "" : v > 0 ? plus : "−"}${t}`; };
export const num = (v: number | null | undefined, digits = 1): string => (v == null ? "–" : `${signed(v, digits, "")} %`);
export const share = (v: number | null, digits = 2): string => (v === null ? "–" : `${signed(v * 100, digits)} %`);
export const yearChange = (s: readonly Point[] | null | undefined): number | null => {
  const now = last(s), then = s && now ? valueAt(s, now.time - 365 * DAY) : null;
  return now && then && now.time - then.time < 400 * DAY ? now.value / then.value - 1 : null;
};
/** The next decision of a central bank whose dates are in the calendar. */
export const nextDecision = (c: Country, now: number) => (c.events ? officialEvents().find((e) => new RegExp(`^${c.events}\\d`).test(e.id) && e.t > now) : undefined);
export const daysTo = (t: number, now: number) => { const d = Math.floor((t - now) / 86_400_000); return d < 1 ? `${countdown(t - now).slice(0, 5)} h` : `${d} day${d === 1 ? "" : "s"}`; };
interface Asked { data?: unknown; error: string | null; retry: () => void }

/** Why numbers are missing or old, with a button that asks again (D-166). Nothing when every source answered. */
export function Failed({ of, more = [] }: { of: readonly Asked[]; more?: readonly string[] }) {
  const errors = [...new Set([...of.flatMap((x) => x.error ?? []), ...more])], copy = of.map((x) => copyOf(x.data)).filter((d): d is string => !!d).sort()[0];
  const again = <button type="button" className="btn" data-retry onClick={() => of.forEach((x) => x.retry())}>Try again</button>;
  return (
    <>
      {errors.map((e) => <div key={e} className="banner retry" role="alert">{e} {again}</div>)}
      {copy && <div className="banner subtle retry" role="status" data-copy={copy}>The BIS cannot be asked just now. These BIS figures are a stored copy of {dayText(dayOf(copy))}. {again}</div>}
    </>
  );
}
export const Source = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
export const Choice = ({ label, value, options, onPick }: { label: string; value: string; options: [string, string][]; onPick: (v: string) => void }) => (
  <div className="timeframes" role="group" aria-label={label}>{options.map(([id, text]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)}>{text}</button>)}</div>
);

export interface Sort<K> { by: K; down: boolean }
export const order = (s: Sort<unknown>, a: number | null, b: number | null) => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : s.down ? b - a : a - b);
/** A column title that sorts; a second click turns the order around. */
export function Head<K extends string>({ sort, set, by, title, children }: { sort: Sort<K>; set: (s: Sort<K>) => void; by: K; title?: string; children: React.ReactNode }) {
  const on = sort.by === by;
  return (
    <th title={title} aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined}>
      <button type="button" className="link" data-sort={by} onClick={() => set({ by, down: on ? !sort.down : true })}>{children}{on ? (sort.down ? " ↓" : " ↑") : ""}</button></th>
  );
}

/** Where a value stands between the lowest and the highest of a period. */
export const RangeCell = ({ m, text }: { m: Moves; text: (v: number) => string }) => <td className="range-cell"><small>{text(m.low)}</small><span className="range-bar"><i style={{ left: `${m.high > m.low ? (m.now - m.low) / (m.high - m.low) * 100 : 50}%` }} /></span><small>{text(m.high)}</small></td>;
export type Span = "day" | "week" | "month" | "quarter" | "year";
export const SPAN_NAMES: Record<Span, string> = { day: "1 day", week: "1 week", month: "1 month", quarter: "3 months", year: "1 year" };
export const MoveCells = ({ m, spans, text }: { m: Moves | null; spans: readonly Span[]; text: (v: number) => string }) => <>{spans.map((s) => { const v = m?.[s] ?? null; return <td key={s} className={side(v === null ? null : Number(v.toFixed(6)))}>{v === null ? "–" : text(v)}</td>; })}</>;
export const Loading = ({ slow = false }: { slow?: boolean }) => <p className="muted term-note">Loading…{slow ? " The European Central Bank's server often needs half a minute." : ""}</p>;
export const dated = (m: Moves | null): string => (m ? dayText(m.time) : "");
