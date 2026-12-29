/**
 * The prop firm guard (brief item 27): the limits the owner typed in, against the trades in the journal. No firm's rules
 * are built in. It counts closed trades only: a loss still open is not in it.
 */
import { moneyOf, type Trade } from "./journal";

export const PROP_KEY = "prop.v1";
export interface Rules {
  /** Balance at the start, then limits in money; 0 means the rule is not used. */
  start: number; dailyLoss: number; maxLoss: number;
  /** none: a floor below the starting balance. trade: it follows the highest balance after any trade. day: after any day. */
  trailing: "none" | "trade" | "day";
  /** The hour (UTC) at which the firm's day begins. */
  resetHour: number;
  /** The best day may be at most this percent of the whole profit. */
  consistency: number;
  maxRisk: number; stopMinutes: number; target: number;
}
export const NO_RULES: Rules = { start: 0, dailyLoss: 0, maxLoss: 0, trailing: "none", resetHour: 0, consistency: 0, maxRisk: 0, stopMinutes: 0, target: 0 };

export function cleanRules(raw: unknown): Rules {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Rules, unknown>>;
  const n = (v: unknown, most: number) => (typeof v === "number" && v > 0 && v <= most ? v : 0);
  return { start: n(r.start, 1e12), dailyLoss: n(r.dailyLoss, 1e12), maxLoss: n(r.maxLoss, 1e12), trailing: r.trailing === "trade" || r.trailing === "day" ? r.trailing : "none",
    resetHour: Math.floor(n(r.resetHour, 23)), consistency: n(r.consistency, 100), maxRisk: n(r.maxRisk, 1e12), stopMinutes: n(r.stopMinutes, 10_000), target: n(r.target, 1e12) };
}

export interface Row { key: "daily" | "max" | "target" | "consistency"; name: string; text: string; left: number; level: "fine" | "close" | "broken" }
export interface Guard { balance: number; rows: Row[]; warnings: string[]; unknown: number }

const money = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Less than a quarter of the limit left is "close". */
const level = (left: number, limit: number): Row["level"] => (left <= 0 ? "broken" : left < limit / 4 ? "close" : "fine");

export function guard(rules: Rules, trades: Trade[], now: number): Guard {
  const dayOf = (ms: number) => Math.floor((ms - rules.resetHour * 3_600_000) / 86_400_000);
  const closed = trades.filter((t) => t.exit !== null).sort((a, b) => (a.closed ?? a.opened) - (b.closed ?? b.opened));
  const days = new Map<number, number>();
  let balance = rules.start, peak = rules.start, unknown = 0, lowest = Infinity, day = NaN;
  for (const t of closed) {
    const got = moneyOf(t);
    if (got === null) { unknown++; continue; }
    const d = dayOf(t.closed ?? t.opened);
    if (rules.trailing === "day" && d !== day) peak = Math.max(peak, balance);
    day = d;
    balance += got;
    days.set(d, (days.get(d) ?? 0) + got);
    lowest = Math.min(lowest, balance - (peak - rules.maxLoss)); // the room left just after this trade
    if (rules.trailing === "trade") peak = Math.max(peak, balance);
  }
  if (rules.trailing === "day" && day !== dayOf(now)) peak = Math.max(peak, balance);

  const rows: Row[] = [], warnings: string[] = [], today = days.get(dayOf(now)) ?? 0, profit = balance - rules.start;
  if (rules.dailyLoss) {
    const left = rules.dailyLoss + Math.min(0, today);
    rows.push({ key: "daily", name: "Loss today", left: Math.max(0, left), level: level(left, rules.dailyLoss), text: `${money(Math.max(0, left))} of ${money(rules.dailyLoss)} left; today ${money(today)}` });
  }
  if (rules.maxLoss) {
    const floor = peak - rules.maxLoss, left = balance - floor, touched = lowest <= 0;
    rows.push({ key: "max", name: rules.trailing === "none" ? "Largest loss" : "Trailing drawdown", left: Math.max(0, left), level: touched ? "broken" : level(left, rules.maxLoss),
      text: touched && left > 0 ? `the floor was touched earlier; now ${money(left)} above ${money(floor)}` : `${money(Math.max(0, left))} above the floor of ${money(floor)}` });
  }
  if (rules.target) {
    const left = Math.max(0, rules.target - profit);
    rows.push({ key: "target", name: "Profit target", left, level: "fine", text: left ? `${money(left)} to go; ${money(profit)} of ${money(rules.target)}` : `reached: ${money(profit)}` });
  }
  if (rules.consistency && profit > 0) {
    const best = Math.max(...days.values()), share = (best / profit) * 100;
    rows.push({ key: "consistency", name: "Consistency", left: Math.max(0, rules.consistency - share), level: share > rules.consistency ? "broken" : "fine",
      text: `best day ${money(best)} is ${share.toFixed(0)}% of the profit; the rule allows ${rules.consistency}%` });
  }
  for (const t of trades.filter((x) => x.exit === null)) {
    if (rules.stopMinutes && t.stop === null) {
      const left = Math.ceil((t.opened + rules.stopMinutes * 60_000 - now) / 60_000);
      warnings.push(left > 0 ? `${t.symbol}: ${left} ${left === 1 ? "minute" : "minutes"} to set a stop` : `${t.symbol}: the time to set a stop has passed`);
    }
    if (rules.maxRisk && t.risked !== null && t.risked > rules.maxRisk) warnings.push(`${t.symbol}: ${money(t.risked)} at risk, over the limit of ${money(rules.maxRisk)}`);
  }
  if (rules.maxRisk) for (const t of closed) if (t.risked !== null && t.risked > rules.maxRisk && dayOf(t.closed ?? t.opened) === dayOf(now)) warnings.push(`${t.symbol}: ${money(t.risked)} was at risk today, over the limit of ${money(rules.maxRisk)}`);
  return { balance, rows: rules.start || rules.dailyLoss || rules.target ? rows : [], warnings, unknown };
}
