/**
 * Two layers for whole days on the price chart (D-144). "Expected range": how far options expected the price to move on a day, drawn
 * around its opening price at midnight UTC. "Time quarters": the day, its four parts of six hours and their four parts of 90 minutes.
 */
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";

import { fonts, palette, rgba } from "../theme";
import { timeToLogical } from "./drawings";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];
export const DAY = 86_400;
interface Bar { time: number; open: number; close: number }

/** One day (UTC) with its opening price and the usual size of a day's move, 0.02 = 2 %. */
export interface DayRange { from: number; open: number; move: number; /** The day is over and closed inside one usual move; null while it runs. */ inside: boolean | null }
/**
 * The volatility of a day is the one known when it began: the last value of the day before (`vols`: start of a day -> percent a
 * year). Days whose first candle is missing are left out, because their opening price is not known.
 */
export function dayRanges(bars: readonly Bar[], vols: ReadonlyMap<number, number>): DayRange[] {
  const out: DayRange[] = [];
  let last: Bar | null = null;
  for (const b of bars) {
    const from = Math.floor(b.time / DAY) * DAY, now = out[out.length - 1];
    if (now && last && from !== now.from && last.time < now.from + DAY && last.time >= now.from) now.inside = Math.abs(Math.log(last.close / now.open)) <= now.move;
    if (b.time === from) { const v = vols.get(from - DAY); if (v !== undefined && b.open > 0) out.push({ from, open: b.open, move: v / 100 / Math.sqrt(365), inside: null }); }
    last = b;
  }
  return out;
}

export interface Quarter { /** 0: a day, 1: six hours, 2: 90 minutes. */ level: 0 | 1 | 2; name: string; /** 1 to 4 within the next larger one, 0: none (Friday to Sunday). */ n: number; from: number; to: number }
const hours = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", hourCycle: "h23" }), WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Start of the day that contains `t`: midnight UTC, or 18:00 in New York of the evening before, summer time included. */
function dayStart(t: number, newYork: boolean): number {
  if (!newYork) return Math.floor(t / DAY) * DAY;
  const offset = (at: number) => (new Date(at * 1000).getUTCHours() - Number(hours.format(new Date(at * 1000))) + 24) % 24, shift = (18 + offset(t)) * 3600;
  return Math.floor((t - shift) / DAY) * DAY + shift;
}
export function quartersOf(from: number, to: number, newYork: boolean): Quarter[] {
  const out: Quarter[] = [];
  for (let start = dayStart(from, newYork), k = 0; start < to && k < 400; k++) {
    // The next day begins where the clock says, so days with a change of the clock have 23 or 25 hours.
    const end = dayStart(start + DAY + 7200, newYork), day = new Date((start + DAY / 2) * 1000).getUTCDay();
    out.push({ level: 0, name: WEEK[day]!, n: day >= 1 && day <= 4 ? day : 0, from: start, to: end });
    for (let q = 0; q < 4; q++) {
      const a = start + q * 21_600, b = q === 3 ? end : a + 21_600;
      out.push({ level: 1, name: `Q${q + 1}`, n: q + 1, from: a, to: b });
      for (let s = 0; s < 4; s++) out.push({ level: 2, name: `Q${s + 1}`, n: s + 1, from: a + s * 5400, to: s === 3 ? b : a + (s + 1) * 5400 });
    }
    start = end;
  }
  return out.filter((q) => q.to > from && q.from < to);
}

const ROW = 14, LEVEL_NAMES = ["day", "6 h", "90 min"];
export class DayLayer implements ISeriesPrimitive<Time> {
  private ranges: DayRange[] = [];
  private quarters: Quarter[] = [];
  private times: readonly number[] = [];
  private digits = 2;
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private readonly views: IPrimitivePaneView[];

  constructor() {
    const back: IPrimitivePaneRenderer = { draw: (t) => this.drawRanges(t) }, front: IPrimitivePaneRenderer = { draw: (t) => this.drawQuarters(t) };
    this.views = [{ zOrder: () => "bottom", renderer: () => back }, { zOrder: () => "top", renderer: () => front }];
  }
  attached(p: SeriesAttachedParameter<Time>): void { this.chart = p.chart as IChartApi; this.series = p.series as ISeriesApi<SeriesType>; this.requestUpdate = p.requestUpdate; }
  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return this.views; }
  updateAllViews(): void {}
  /** `times`: start of every candle. */
  set(ranges: DayRange[], quarters: Quarter[], times: readonly number[], digits: number): void {
    if (!ranges.length && !quarters.length && !this.ranges.length && !this.quarters.length) return;
    this.ranges = ranges; this.quarters = quarters; this.times = times; this.digits = digits;
    this.requestUpdate?.();
  }
  /** Left edge of the candle that begins at `t`, also between candles and after the last one. */
  private scale(): ((t: number) => number) | null {
    const ts = this.chart?.timeScale(), a = ts?.logicalToCoordinate(0 as never) ?? null, b = ts?.logicalToCoordinate(1 as never) ?? null;
    if (a === null || b === null || this.times.length < 2) return null;
    return (t) => a + ((timeToLogical(this.times, t) ?? 0) - 0.5) * (b - a);
  }
  private drawRanges(target: DrawTarget): void {
    const x = this.scale(), series = this.series;
    if (!x || !series || !this.ranges.length) return;
    target.useMediaCoordinateSpace(({ context: g, mediaSize }) => {
      const last = this.ranges[this.ranges.length - 1]!;
      g.font = `10.5px ${fonts.mono}`; g.textBaseline = "middle";
      for (const r of this.ranges) {
        const left = x(r.from), right = x(r.from + DAY), y = (s: number) => series.priceToCoordinate(r.open * Math.exp(s * r.move));
        if (right < 0 || left > mediaSize.width) continue;
        const [up2, up1, open, low1, low2] = [2, 1, 0, -1, -2].map(y);
        if (up1 == null || low1 == null || up2 == null || low2 == null || open == null) continue;
        g.fillStyle = rgba(palette.accent, 0.035); g.fillRect(left, up2, right - left, low2 - up2);
        g.fillStyle = rgba(palette.accent, 0.055); g.fillRect(left, up1, right - left, low1 - up1);
        const line = (at: number, alpha: number, dash: number[]) => { g.strokeStyle = rgba(palette.accent, alpha); g.setLineDash(dash); g.lineWidth = 1; g.beginPath(); g.moveTo(left, Math.round(at) + 0.5); g.lineTo(right, Math.round(at) + 0.5); g.stroke(); };
        line(up1, 0.85, []); line(low1, 0.85, []); line(up2, 0.5, [4, 4]); line(low2, 0.5, [4, 4]); line(open, 0.4, [1, 3]);
        g.setLineDash([]);
        if (r === last) {
          const at = Math.min(mediaSize.width - 6, right - 4);
          g.textAlign = "right";
          ([[up2, 2], [up1, 1], [low1, -1], [low2, -2]] as const).forEach(([h, s]) => {
            const text = `${s > 0 ? "+" : "−"}${Math.abs(s)}σ ${(r.open * Math.exp(s * r.move)).toFixed(this.digits)}`;
            g.fillStyle = rgba(palette.surface, 0.8); g.fillRect(at - text.length * 6.5 - 4, h - 15, text.length * 6.5 + 8, 14); g.fillStyle = palette.muted; g.fillText(text, at, h - 8);
          });
        }
      }
    });
  }
  private drawQuarters(target: DrawTarget): void {
    const x = this.scale();
    if (!x || !this.quarters.length) return;
    target.useMediaCoordinateSpace(({ context: g, mediaSize }) => {
      // A level whose boxes would be narrower than a letter is left out.
      const wide = [0, 1, 2].map((l) => { const q = this.quarters.find((k) => k.level === l); return q ? x(q.to) - x(q.from) : 0; }), rows = [2, 1, 0].filter((l) => wide[l]! >= 16), top = mediaSize.height - rows.length * ROW - 2;
      g.font = `10px ${fonts.mono}`; g.textBaseline = "middle"; g.textAlign = "center";
      for (const q of this.quarters) {
        const row = rows.indexOf(q.level), a = x(q.from), b = x(q.to);
        if (b < 0 || a > mediaSize.width) continue;
        if (q.level === 1 && wide[1]! >= 16) { g.strokeStyle = rgba(palette.muted, q.n === 1 ? 0.4 : 0.2); g.setLineDash([2, 5]); g.beginPath(); g.moveTo(Math.round(a) + 0.5, 0); g.lineTo(Math.round(a) + 0.5, top); g.stroke(); g.setLineDash([]); }
        if (row < 0) continue;
        const y = top + row * ROW, left = Math.max(0, a), right = Math.min(mediaSize.width, b);
        g.fillStyle = palette.surface; g.fillRect(a, y, b - a, ROW);
        g.fillStyle = rgba(palette.accent, q.n ? 0.06 + 0.07 * q.n : 0.03); g.fillRect(a + 0.5, y + 0.5, b - a - 1, ROW - 1);
        if (right - left > 22) { g.fillStyle = q.n ? palette.text : palette.muted; g.fillText(q.level === 0 && q.n && right - left > 52 ? `${q.name} Q${q.n}` : q.name, (left + right) / 2, y + ROW / 2 + 0.5); }
      }
      g.textAlign = "left"; g.fillStyle = palette.muted;
      rows.forEach((l, k) => { const name = LEVEL_NAMES[l]!, w = name.length * 6.2 + 8; g.fillStyle = rgba(palette.surface, 0.85); g.fillRect(0, top + k * ROW, w, ROW); g.fillStyle = palette.muted; g.fillText(name, 4, top + k * ROW + ROW / 2 + 0.5); });
    });
  }
}
