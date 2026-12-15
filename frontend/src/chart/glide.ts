/**
 * Smooth live candles (D-123). Trades arrive in bursts; drawing each one at once makes the candle jump. The
 * candle on screen glides to the newest values instead, a little on every screen frame, and has arrived after
 * about a quarter of a second. Only the drawing glides: the numbers in the readout are always the exact ones.
 */
import type { IChartApi } from "lightweight-charts";

export interface Ohlc { time: number; open: number; high: number; low: number; close: number }

/** Time in which the remaining distance shrinks to about a third (ms). */
export const GLIDE_MS = 70;

export class CandleGlide {
  private goal: Ohlc | null = null;
  private now: Ohlc | null = null;

  constructor(private tau = GLIDE_MS) {}

  /** The newest real candle. A new candle grows out of its open; the first one ever is shown as it is. */
  to(bar: Ohlc, snap = false): void {
    const { time, open, high, low, close } = bar;
    this.goal = { time, open, high, low, close };
    if (snap || !this.now || time < this.now.time) this.now = { ...this.goal };
    else if (time !== this.now.time) this.now = { time, open, high: open, low: open, close: open };
    else this.now.open = open;
  }

  /** Moves on by `dt` milliseconds and returns the candle to draw now. */
  step(dt: number): Ohlc | null {
    const g = this.goal, n = this.now;
    if (!g || !n) return null;
    const k = 1 - Math.exp(-Math.max(0, dt) / this.tau), near = Math.abs(g.close) * 1e-6;
    const toward = (from: number, to: number) => (Math.abs(to - from) <= near ? to : from + (to - from) * k);
    n.close = toward(n.close, g.close);
    // Body and wicks always fit together, and never reach beyond prices that were traded.
    n.high = Math.max(toward(n.high, g.high), n.close, n.open);
    n.low = Math.min(toward(n.low, g.low), n.close, n.open);
    return { ...n };
  }

  settled(): boolean {
    const g = this.goal, n = this.now;
    return !g || !n || (g.close === n.close && g.high === n.high && g.low === n.low && g.time === n.time);
  }

  reset(): void { this.goal = this.now = null; }
}

/** People who asked their system for less motion get every update at once. */
export const calm = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let held = false;
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", () => { held = true; }, true);
  for (const e of ["pointerup", "pointercancel", "blur"]) window.addEventListener(e, () => { held = false; }, true);
}

/** Runs `add`, which appends one candle, and slides the chart over instead of jumping by a candle's width. */
export function slideIn(chart: IChartApi, add: () => void): void {
  const ts = chart.timeScale(), before = ts.scrollPosition();
  add();
  // Only while the newest candle is in view, and never under the user's hand.
  if (held || before < 0 || calm() || document.hidden) return;
  ts.scrollToPosition(before - 1, false);
  ts.scrollToPosition(before, true);
}
