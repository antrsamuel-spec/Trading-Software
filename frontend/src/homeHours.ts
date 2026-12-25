/**
 * Is the exchange behind a contract open? (D-145) The same rules as the engine (src/tradinglab/home_hours.py), from
 * the same file: the engine sends config/home_hours.toml along with the list of markets.
 */
import type { SymbolInfo } from "./api";
import { wallClock, type CalEvent } from "./calendar/events";

export interface HomeMarket {
  id: string; label: string; city: string; timezone: string;
  open: string; close: string; break_start: string | null; break_end: string | null;
  pre: string | null; after: string | null; night: string | null; day_start: string | null;
  covers_to: string | null; closed: string[]; early: Record<string, string>;
}
export type HomeState = "open" | "pre" | "after" | "night" | "break" | "closed";
export const STATE_TEXT: Record<HomeState, string> = { open: "Open", pre: "Trading before the opening", after: "Trading after the close", night: "Night trading", break: "Break", closed: "Closed" };

const DAY = 86_400_000;
const minutes = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const dateOf = (utcDay: number): string => new Date(utcDay * DAY).toISOString().slice(0, 10);

export interface Session { /** The trading day, as a date. */ day: string; open: number; close: number }
interface Plan { changes: { t: number; state: HomeState }[]; sessions: Session[] }
const plans = new Map<string, Plan>();
const REACH = 10;

function planAround(m: HomeMarket, now: number): Plan {
  const today = Math.floor(now / DAY), key = `${m.id}:${today}:${m.closed.length}`, have = plans.get(key);
  if (have) return have;
  const closed = new Set(m.closed), isDay = (d: number) => { const w = new Date(d * DAY).getUTCDay(); return w > 0 && w < 6 && !closed.has(dateOf(d)); };
  const at = (d: number, time: string) => wallClock(m.timezone, dateOf(d), time);
  const changes: Plan["changes"] = [], sessions: Session[] = [], add = (t: number, state: HomeState) => { changes.push({ t, state }); };
  for (let d = today - REACH; d <= today + REACH; d++) {
    if (!isDay(d)) continue;
    const close = m.early[dateOf(d)] ?? m.close;
    if (m.day_start) {
      const open = at(d - 1, m.day_start), end = at(d, close);
      add(open, "open");
      add(end, minutes(close) < minutes(m.day_start) && isDay(d + 1) ? "break" : "closed");
      sessions.push({ day: dateOf(d), open, close: end });
      continue;
    }
    if (m.night) add(at(d - 1, m.night), "night");
    if (m.pre) add(at(d, m.pre), "pre");
    const open = at(d, m.open), end = at(d, close);
    add(open, "open");
    if (m.break_start && m.break_end && minutes(m.break_start) < minutes(close)) { add(at(d, m.break_start), "break"); add(at(d, m.break_end), "open"); }
    add(end, m.after ? "after" : "closed");
    if (m.after) add(at(d, clock(minutes(close) + minutes(m.after) - minutes(m.close))), "closed");
    sessions.push({ day: dateOf(d), open, close: end });
  }
  // At the same moment the later entry wins: the next day's night begins when the evening ends.
  const plan = { changes: changes.map((c, i) => ({ ...c, i })).sort((a, b) => a.t - b.t || a.i - b.i).filter((c, i, all) => all[i + 1]?.t !== c.t), sessions };
  if (plans.size > 60) plans.clear();
  plans.set(key, plan);
  return plan;
}

export interface HomeNow {
  state: HomeState;
  /** When this state ends (ms). */
  until: number;
  /** The session that is running, if one is. */
  session: Session | null;
  /** The last finished session and the next one. */
  last: Session; next: Session;
}
export function homeNow(m: HomeMarket, now: number): HomeNow {
  const { changes, sessions } = planAround(m, now), k = changes.findIndex((c) => c.t > now), before = sessions.filter((s) => s.close <= now);
  return { state: changes[k - 1]!.state, until: changes[k]!.t, session: sessions.find((s) => s.open <= now && now < s.close) ?? null, last: before[before.length - 1]!, next: sessions.find((s) => s.open > now)! };
}
export const isOpen = (m: HomeMarket, now: number): boolean => homeNow(m, now).state === "open";

let homes: Record<string, HomeMarket> = {};
/** Called when the list of markets arrives. */
export function setHomes(list: Record<string, HomeMarket> | undefined): void { homes = list ?? {}; plans.clear(); }
export const allHomes = (): readonly HomeMarket[] => Object.values(homes);
export const homeOf = (s: SymbolInfo | undefined): HomeMarket | null => (s?.home_market ? homes[s.home_market] ?? null : null);
/** The exchange whose hours matter for a market: its own, and New York's for a coin. */
export const hoursFor = (s: SymbolInfo | undefined): HomeMarket | null => homeOf(s) ?? homes.us_stocks ?? null;
/** How a candle that opens at `seconds` is labelled, like the engine does. */
export const sessionAt = (s: SymbolInfo | undefined, seconds: number): "rth" | "eth" | "continuous" => { const m = homeOf(s); return !m ? "continuous" : isOpen(m, seconds * 1000) ? "rth" : "eth"; };

// ---- the calendar ----

/** US holidays by month, for the exchanges in New York. */
const US_DAYS: Record<number, string> = { 2: "Presidents' Day", 3: "Good Friday", 4: "Good Friday", 5: "Memorial Day", 6: "Juneteenth", 7: "Independence Day", 9: "Labor Day", 11: "Thanksgiving", 12: "Christmas" };
const holiday = (date: string): string => { const m = Number(date.slice(5, 7)); return m === 1 ? (Number(date.slice(8)) <= 2 ? "New Year's Day" : "Martin Luther King Jr. Day") : US_DAYS[m] ?? ""; };
/** The third Friday of a month, or the trading day before it. */
export function thirdFriday(year: number, month: number, closed: ReadonlySet<string>): string {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  let d = Date.UTC(year, month, 1 + ((5 - first + 7) % 7) + 14);
  while (closed.has(new Date(d).toISOString().slice(0, 10))) d -= DAY;
  return new Date(d).toISOString().slice(0, 10);
}

/** Days without trading or with an early close, and the days on which US stock options end, in the next `days` days. */
export function homeEvents(markets: readonly HomeMarket[], now: number, days = 120): CalEvent[] {
  const out: CalEvent[] = [], from = now - DAY, to = now + days * DAY;
  for (const m of markets) {
    const us = m.id === "us_stocks", Label = m.label[0]!.toUpperCase() + m.label.slice(1), who = m.label.replace(/^the /, ""), importance = us ? 2 as const : 1 as const, source = "Trading calendar of the exchange";
    const open = (date: string) => wallClock(m.timezone, date, m.open);
    for (const date of m.closed) {
      const t = open(date);
      if (t > from && t < to) out.push({ id: `closed-${m.id}-${date}`, t, title: `${Label}: closed all day${us && holiday(date) ? ` (${holiday(date)})` : ""}`, kind: "holiday", importance, coins: [who], source,
        why: "The contracts on Binance trade on, but nobody sets the real price until the next opening. Little is traded, moves can reverse, and news of the day shows up as a jump." });
    }
    for (const [date, close] of Object.entries(m.early)) {
      const t = wallClock(m.timezone, date, close);
      if (t > from && t < to) out.push({ id: `early-${m.id}-${date}`, t, title: `${Label}: close early at ${close}`, kind: "holiday", importance: 1, coins: [who], source, why: "A shortened day before or after a holiday, usually a quiet one." });
    }
    if (!us) continue;
    const closed = new Set(m.closed), start = new Date(from);
    for (let k = 0; k <= Math.ceil(days / 28); k++) {
      const month = start.getUTCMonth() + k, date = thirdFriday(start.getUTCFullYear(), month, closed), t = wallClock(m.timezone, date, m.close), quarter = (month % 12) % 3 === 2;
      if (t > from && t < to) out.push({ id: `usopt-${date}`, t, title: quarter ? "US stock options, index options and index futures end together" : "Monthly US stock options end", kind: "options", importance: quarter ? 2 : 1, coins: [who],
        source: "Rule: third Friday of the month", why: quarter ? "Four times a year options and futures on stocks and indexes end on one day, and index funds adjust their holdings at the close. Far more is traded than usual, above all in the last minutes."
          : "Options on single stocks and funds of this month end. Prices can stay near a much-traded strike price until then and move more freely afterwards." });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
