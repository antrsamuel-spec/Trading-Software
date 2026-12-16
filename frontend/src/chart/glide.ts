/**
 * Fluid live charts (D-123, D-124). Trades arrive in bursts; drawing each one at once makes a chart jump. What is
 * on screen follows the newest values like a weight on a soft spring instead: it keeps its speed when the next
 * trade arrives, so many small trades become one calm movement. Only the drawing follows: the numbers in the
 * readout are always the exact ones.
 */
import type { IChartApi } from "lightweight-charts";

export interface Ohlc { time: number; open: number; high: number; low: number; close: number }

/** How soft the spring is (ms): most of the way is done after this time, all of it after about three times as long. */
export const GLIDE_MS = 160;

/** One number on a critically damped spring: no jerk when the goal moves, no swinging around it. */
export class Spring {
  value: number;
  goal: number;
  private speed = 0;

  constructor(value: number, private soft = GLIDE_MS) { this.value = this.goal = value; }

  jump(value: number): void { this.value = this.goal = value; this.speed = 0; }

  /** Exact solution for `dt` milliseconds, so the path is the same at every frame rate. */
  step(dt: number): number {
    const w = 2 / this.soft, off = this.value - this.goal, pull = (this.speed + w * off) * dt, fade = Math.exp(-w * Math.max(0, dt));
    this.value = this.goal + (off + pull) * fade;
    this.speed = (this.speed - w * pull) * fade;
    const near = Math.max(Math.abs(this.goal), 1e-9) * 1e-6;
    if (Math.abs(this.value - this.goal) <= near && Math.abs(this.speed) * this.soft <= near) this.jump(this.goal);
    return this.value;
  }

  settled(): boolean { return this.value === this.goal && this.speed === 0; }
}

export class CandleGlide {
  private goal: Ohlc | null = null;
  private close = new Spring(0);
  private high = new Spring(0);
  private low = new Spring(0);

  /** The newest real candle. A new candle grows out of its open; the first one ever is shown as it is. */
  to(bar: Ohlc, snap = false): void {
    const { time, open, high, low, close } = bar, old = this.goal;
    this.goal = { time, open, high, low, close };
    if (snap || !old || time < old.time) { this.close.jump(close); this.high.jump(high); this.low.jump(low); return; }
    if (time !== old.time) { this.close.jump(open); this.high.jump(open); this.low.jump(open); }
    this.close.goal = close; this.high.goal = high; this.low.goal = low;
  }

  /** Moves on by `dt` milliseconds and returns the candle to draw now. */
  step(dt: number): Ohlc | null {
    const g = this.goal;
    if (!g) return null;
    // The spring can swing past a price that turned around: never draw a price that was not traded.
    const close = Math.min(g.high, Math.max(g.low, this.close.step(dt)));
    // Body and wicks always fit together.
    const high = Math.min(g.high, Math.max(this.high.step(dt), close, g.open)), low = Math.max(g.low, Math.min(this.low.step(dt), close, g.open));
    return { time: g.time, open: g.open, high, low, close };
  }

  settled(): boolean { return !this.goal || (this.close.settled() && this.high.settled() && this.low.settled()); }

  reset(): void { this.goal = null; }
}

/** Single points that follow their newest value: the last volume bar, the ends of indicator lines. */
export class PointGlide {
  private points = new Map<string, { time: number; spring: Spring; draw: (value: number) => void }>();

  /** `from`: where a point of a new candle starts; without it, where the last one was. */
  to(key: string, time: number, value: number, draw: (value: number) => void, from?: number, snap = false): void {
    const p = this.points.get(key);
    if (!p || snap) { this.points.set(key, { time, spring: new Spring(value), draw }); draw(value); return; }
    if (p.time !== time) { p.time = time; if (from !== undefined) p.spring.jump(from); }
    p.spring.goal = value;
    p.draw = draw;
  }

  step(dt: number): void {
    for (const p of this.points.values()) if (!p.spring.settled()) p.draw(p.spring.step(dt));
  }

  settled(): boolean { return [...this.points.values()].every((p) => p.spring.settled()); }
}

/**
 * The price scale: when the visible candles need more or less room, the scale opens or closes gradually. At once
 * when the person moves the chart themselves, or when the new range is something else entirely.
 */
export class ScaleGlide {
  private low: Spring | null = null;
  private high: Spring | null = null;
  private at = 0;

  range(min: number, max: number, now: number, snap: boolean): { min: number; max: number } {
    const size = max - min, dt = Math.min(100, now - this.at);
    this.at = now;
    if (!this.low || !this.high || snap || !(size > 0) || max < this.low.value || min > this.high.value
      || (this.high.value - this.low.value) > size * 3 || size > (this.high.value - this.low.value) * 3) {
      this.low = new Spring(min); this.high = new Spring(max);
      return { min, max };
    }
    this.low.goal = min; this.high.goal = max;
    return { min: this.low.step(dt), max: this.high.step(dt) };
  }

  /** Still on its way. A scale set by hand no longer asks for its range, and then counts as finished. */
  moving(now: number): boolean { return !!this.low && !!this.high && now - this.at < 200 && !(this.low.settled() && this.high.settled()); }
}

/** People who asked their system for less motion get every update at once. */
export const calm = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let held = false, wheeled = 0;
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", () => { held = true; }, true);
  for (const e of ["pointerup", "pointercancel", "blur"]) window.addEventListener(e, () => { held = false; }, true);
  window.addEventListener("wheel", () => { wheeled = performance.now(); }, { capture: true, passive: true });
}
/** The person is moving or zooming something right now: charts must follow the hand, not a spring. */
export const handsOn = (): boolean => held || performance.now() - wheeled < 400;

/** Runs `add`, which appends one candle, and slides the chart over instead of jumping by a candle's width. */
export function slideIn(chart: IChartApi, add: () => void): void {
  const ts = chart.timeScale(), before = ts.scrollPosition();
  add();
  // Only while the newest candle is in view, and never under the user's hand.
  if (handsOn() || before < 0 || calm() || document.hidden) return;
  ts.scrollToPosition(before - 1, false);
  ts.scrollToPosition(before, true);
}
