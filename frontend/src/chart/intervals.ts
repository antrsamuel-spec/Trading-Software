/**
 * Timeframes, including the ones typed in (brief item 23). The same rules as data/resample.py for 24/7 markets:
 * candles under a day restart at 00:00 UTC, a week starts on Monday, a month on the 1st.
 */
const DAY = 86_400;
const UNIT: Record<string, number> = { m: 60, h: 3600, d: DAY };

export function secondsOf(interval: string): number | undefined {
  if (interval === "1w") return 7 * DAY;
  if (interval === "1M") return 31 * DAY;   // its longest
  const m = /^([1-9]\d{0,3})([mhd])$/.exec(interval);
  if (!m) return undefined;
  const s = Number(m[1]) * UNIT[m[2]!]!;
  return s < DAY || interval === "1d" ? s : undefined;
}

/** What was typed, written the one way the app writes it: "90" is "90m", "120m" is "2h". Capital M means months. */
export function typedInterval(text: string): string | null {
  const t = text.trim();
  if (/^(1?M)$/.test(t)) return "1M";
  if (/^1?[wW]$/.test(t)) return "1w";
  if (/^1?[dD]$/.test(t)) return "1d";
  const m = /^([1-9]\d{0,3})\s*([mhH]?)$/.exec(t);
  if (!m) return null;
  const minutes = Number(m[1]) * (m[2]!.toLowerCase() === "h" ? 60 : 1);
  if (minutes > 1440) return null;
  if (minutes === 1440) return "1d";
  return minutes % 60 === 0 ? `${minutes / 60}h` : `${minutes}m`;
}

/** The start of the candle a moment (in seconds) belongs to. */
export function startOf(time: number, interval: string): number {
  const day = Math.floor(time / DAY) * DAY;
  if (interval === "1w") return day - ((new Date(day * 1000).getUTCDay() + 6) % 7) * DAY;
  if (interval === "1M") { const d = new Date(day * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth()) / 1000; }
  const step = secondsOf(interval) ?? 60;
  return step >= DAY ? day : day + Math.floor((time - day) / step) * step;
}

/** Where the candle after the one starting at `start` starts. */
export function nextStart(start: number, interval: string): number {
  if (interval === "1M") { const d = new Date(start * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1) / 1000; }
  const step = secondsOf(interval) ?? 60, next = start + step;
  if (step >= DAY) return next;
  return Math.min(next, (Math.floor(start / DAY) + 1) * DAY);
}

/** The exchange streams these itself; anything else is put together from shorter candles. */
export const NATIVE = ["1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "12h", "1d", "1w", "1M"];

/** The stored timeframe a typed one is built from. */
export function baseOf(interval: string): string {
  const s = secondsOf(interval) ?? 60;
  return (["1h", "15m", "5m"] as const).find((b) => s % secondsOf(b)! === 0) ?? "1m";
}
