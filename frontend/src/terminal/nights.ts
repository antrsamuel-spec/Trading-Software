/**
 * What happens while the exchange behind a contract is closed (D-145): the move from its close to its next opening,
 * and what the next session made of it. Pure functions, tested without a browser.
 */
import type { HomeMarket, Session } from "../homeHours";
import { wallClock } from "../calendar/events";
import { correlation, type Candle } from "./compare";

const DAY = 86_400_000;
/** Every session of a home market that ended between two moments, oldest first. */
export function sessionsBetween(m: HomeMarket, from: number, to: number): Session[] {
  const closed = new Set(m.closed), out: Session[] = [];
  for (let d = Math.floor(from / DAY) - 1; d <= Math.floor(to / DAY) + 1; d++) {
    const day = new Date(d * DAY).toISOString().slice(0, 10), w = new Date(d * DAY).getUTCDay();
    if (w === 0 || w === 6 || closed.has(day)) continue;
    const open = m.day_start ? wallClock(m.timezone, new Date((d - 1) * DAY).toISOString().slice(0, 10), m.day_start) : wallClock(m.timezone, day, m.open);
    const close = wallClock(m.timezone, day, m.early[day] ?? m.close);
    if (open >= from && close <= to) out.push({ day, open, close });
  }
  return out;
}

export interface Night {
  /** The session that follows, as a date. */
  day: string;
  /** Close and next opening (ms). */
  from: number; to: number;
  /** Change while closed, and from open to close of the session after it. */
  night: number; session: number;
  /** More than one night: a weekend or a holiday. */
  long: boolean;
  /** Dividends paid during the night, as a share of the price: already part of `night` (D-146). */
  paid: number;
}
/** `candles` are half hours. A close inside a half hour (Seoul, Taipei, Shanghai) takes that candle's last price. */
export function nightsOf(candles: readonly Candle[], sessions: readonly Session[], dividends: readonly { time: number; rate: number }[] = []): Night[] {
  const by = new Map(candles.map((c) => [c.time, c])), STEP = 1800;
  const price = (ms: number): number | null => { const s = ms / 1000, at = Math.floor(s / STEP) * STEP, c = by.get(at); return !c ? null : at === s ? c.open : c.close; };
  return sessions.flatMap((s, i) => {
    const before = sessions[i - 1];
    // The pause of an hour between two days of metals or currencies is not a night.
    if (!before || s.open - before.close < 2 * 3_600_000) return [];
    const a = price(before.close), b = price(s.open), c = price(s.close);
    // A share falls by its dividend, but whoever held the contract was paid it: without this the night looks like a loss.
    const paid = dividends.reduce((sum, d) => (d.time * 1000 > before.close && d.time * 1000 <= s.open ? sum - d.rate : sum), 0);
    return a && b && c ? [{ day: s.day, from: before.close, to: s.open, night: b / a - 1 + paid, session: c / b - 1, long: s.open - before.close > 30 * 3_600_000, paid }] : [];
  });
}

export interface Bucket { name: string; count: number; average: number; /** The average may be off by this much by chance (95 %). */ range: number; rose: number }
export interface NightStats {
  count: number;
  /** Usual size of a night's and of a session's move. */
  night: number; session: number;
  /** Correlation of a night with the session after it, and what chance alone reaches (95 %). */
  link: number | null; chance: number;
  buckets: Bucket[];
}
const spread = (v: readonly number[]): number => { const m = v.reduce((a, x) => a + x, 0) / v.length; return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, v.length - 1)); };
export function nightStats(nights: readonly Night[]): NightStats | null {
  if (nights.length < 10) return null;
  const night = spread(nights.map((n) => n.night)), groups: [string, (n: Night) => boolean][] = [
    ["Fell more than usual", (n) => n.night < -night], ["Fell", (n) => n.night < 0 && n.night >= -night], ["Rose", (n) => n.night >= 0 && n.night <= night], ["Rose more than usual", (n) => n.night > night]];
  return {
    count: nights.length, night, session: spread(nights.map((n) => n.session)), link: correlation(nights.map((n) => n.night), nights.map((n) => n.session)), chance: 1.96 / Math.sqrt(nights.length),
    buckets: groups.map(([name, fits]) => {
      const v = nights.filter(fits).map((n) => n.session), count = v.length;
      return { name, count, average: count ? v.reduce((a, x) => a + x, 0) / count : 0, range: count > 1 ? 1.96 * spread(v) / Math.sqrt(count) : 0, rose: count ? v.filter((x) => x > 0).length / count : 0 };
    }),
  };
}
/** Three lines from the same start: held only at night, only during the sessions, and all the time. In percent. */
export function parts(nights: readonly Night[]): { night: { time: number; value: number }[]; session: { time: number; value: number }[]; both: { time: number; value: number }[] } {
  let a = 1, b = 1;
  const out = { night: [] as { time: number; value: number }[], session: [] as { time: number; value: number }[], both: [] as { time: number; value: number }[] };
  for (const n of nights) {
    a *= 1 + n.night; b *= 1 + n.session;
    const time = Math.round(n.to / 1000);
    out.night.push({ time, value: (a - 1) * 100 }); out.session.push({ time, value: (b - 1) * 100 }); out.both.push({ time, value: (a * b - 1) * 100 });
  }
  return out;
}
