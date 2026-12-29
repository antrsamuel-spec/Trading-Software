/** Entry signals of the user's Builder strategies for condition alerts, asked once per closed candle (OBRIUM item 7). */
import { secondsOf } from "../chart/intervals";
import type { Snapshot } from "./conditions";

export type Ask = (slug: string, symbol: string, interval: string) => Promise<{ time: number; side: "long" | "short" }[]>;

/** The exchange needs a moment to publish the candle that just closed. */
const SETTLE_MS = 5000;
const RETRY_MS = 30_000;

interface Watched { since: number; candle: number; asked: number; busy: boolean; found: Snapshot["signals"] }

export function createSignals(ask: Ask) {
  const watched = new Map<string, Watched>();
  return {
    /** Signals of candles that closed after this was first asked for; empty while unknown. */
    get(slug: string, symbol: string, interval: string, now: number): Snapshot["signals"] {
      const key = `${slug}|${symbol}|${interval}`, step = (secondsOf(interval) ?? 60) * 1000;
      let w = watched.get(key);
      if (!w) watched.set(key, (w = { since: now, candle: -1, asked: 0, busy: false, found: [] }));
      const candle = Math.floor((now - SETTLE_MS) / step), at = w;
      if (!at.busy && at.candle !== candle && now - at.asked >= RETRY_MS) {
        at.busy = true;
        at.asked = now;
        ask(slug, symbol, interval).then(
          (signals) => { at.candle = candle; at.found = signals.filter((x) => x.time > at.since).map((x) => ({ id: slug, time: x.time, side: x.side })); },
          () => { at.found = []; },
        ).finally(() => { at.busy = false; });
      }
      return at.found;
    },
  };
}
