/** Footprint cells drawn over the candles of the normal chart (D-131, D-139): zoomed in, each candle with trades opens into
 * price rows tinted by who was aggressive there, with sold × bought volume written in; zoomed out it is an ordinary candle.
 * Like professional order-flow platforms, rows too thin for numbers are combined on screen, the numbers shrink and shorten
 * to fit narrow candles, and diagonal imbalances are written in bold buyer or seller colour. */
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";

import type { FootprintBar } from "../api";
import { cellColor, compact, imbalances, type MergedBar, mergeFactor, mergeRows, tight } from "../footprintGrid";
import { fonts, palette } from "../theme";
import type { Ohlc } from "./style";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];

/** Width of one bar on screen from which the cells replace the candle, and from which numbers are tried. */
export const CELLS_FROM_PX = 14, TEXT_FROM_PX = 24;
/** Width of a bar when a footprint chart opens: wide enough for numbers. */
export const OPEN_BAR_PX = 58;
/** Rows are combined on screen until one is at least this tall (CSS pixels), so a number fits in it. */
export const ROW_PX = 10;
/** Smallest and largest number size (CSS pixels). */
const FONT_MIN = 6.5, FONT_FULL = 8.5, FONT_MAX = 11;
/** Which numbers the cells hold: sold × bought, only the delta of each row (narrow candles), or none. */
export type Numbers = "both" | "delta" | "none";

export class FootprintLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private readonly view: IPrimitivePaneView;
  private bars: readonly FootprintBar[] = [];
  private rowSize = 1;
  private tip: Ohlc | null = null;
  /** Combined rows for the current factor, per bar object (live updates replace only the changed bar). */
  private factor = 1;
  private merged = new WeakMap<FootprintBar, MergedBar>();
  private maxTotal = 0;
  private maxFor = -1;
  private numbers: Numbers = "none";

  /** `indexOf` gives a bar's place on the time axis; `onRows` hears the row size and the numbers shown when zooming changes them. */
  constructor(private readonly indexOf: (time: number) => number | undefined, private readonly onRows: (size: number, numbers: Numbers) => void = () => {}) {
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.draw(target) };
    this.view = { zOrder: () => "normal", renderer: () => renderer };
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this.chart = param.chart;
    this.series = param.series;
    this.requestUpdate = param.requestUpdate;
  }

  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return [this.view]; }
  updateAllViews(): void {}

  setData(bars: readonly FootprintBar[], rowSize: number): void {
    if (rowSize !== this.rowSize) this.merged = new WeakMap();
    this.bars = bars;
    this.rowSize = rowSize;
    this.maxFor = -1;
    this.requestUpdate?.();
  }

  /** The forming candle as it glides: its thin candle beside the cells moves with it. */
  setTip(tip: Ohlc | null): void { this.tip = tip; }

  /** True when bars are wide enough for cells. */
  opened(): boolean { return (this.chart?.timeScale().options().barSpacing ?? 0) >= CELLS_FROM_PX; }

  /** The price range of one row as drawn now. */
  shownRowSize(): number { return this.rowSize * this.factor; }

  /** A bar's rows as drawn now (combined when zoomed out). */
  rows(bar: FootprintBar): MergedBar {
    let m = this.merged.get(bar);
    if (!m) { m = this.factor === 1 ? { levels: bar.levels, poc: bar.poc } : mergeRows(bar, this.shownRowSize()); this.merged.set(bar, m); }
    return m;
  }

  /** Colour strength is relative to the busiest drawn row of everything loaded. */
  private busiest(): number {
    if (this.maxFor !== this.factor) {
      this.maxTotal = 0;
      for (const b of this.bars) for (const l of this.rows(b).levels) if (l.total > this.maxTotal) this.maxTotal = l.total;
      this.maxFor = this.factor;
    }
    return this.maxTotal;
  }

  private draw(target: DrawTarget): void {
    const chart = this.chart, series = this.series;
    if (!chart || !series || !this.bars.length) return;
    const scale = chart.timeScale(), spacing = scale.options().barSpacing, range = scale.getVisibleLogicalRange();
    if (spacing < CELLS_FROM_PX || !range) return;
    const y = (price: number) => series.priceToCoordinate(price);

    // Rows as tall as a number needs: combine 1, 2, 5, 10 ... rows on screen.
    const ref = this.bars[this.bars.length - 1]!.close, a0 = y(ref + this.rowSize), b0 = y(ref);
    if (a0 === null || b0 === null) return;
    const factor = mergeFactor(Math.abs(b0 - a0), ROW_PX);
    if (factor !== this.factor) { this.factor = factor; this.merged = new WeakMap(); this.onRows(this.shownRowSize(), this.numbers); }
    const size = this.shownRowSize(), rowPx = Math.abs(b0 - a0) * factor, maxTotal = this.busiest();

    const visible: { bar: FootprintBar; centre: number; rows: MergedBar }[] = [];
    for (const bar of this.bars) {
      const index = this.indexOf(bar.time);
      if (index === undefined || index < range.from - 1 || index > range.to + 1 || !bar.levels.length) continue;
      const centre = scale.logicalToCoordinate(index as never);
      if (centre !== null) visible.push({ bar, centre, rows: this.rows(bar) });
    }

    target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      const half = spacing * 0.48, candleCss = Math.max(2, Math.min(5, spacing * 0.07)), cellCss = 2 * half - candleCss - 2;
      // One number size for every visible candle, as large as the row and the longest number allow. Like professional
      // platforms: sold × bought when it fits, shorter numbers when the full ones do not, and only the delta of each row
      // when the candle is too narrow for two numbers. A digit of the monospaced font is `digit` wide per pixel of size.
      ctx.save();
      ctx.font = `500 100px ${fonts.mono}`;
      const digit = ctx.measureText("0").width / 100, margin = 2, narrowGap = 2;
      const longestOf = (texts: (l: MergedBar["levels"][number]) => string[]) => {
        let longest = 1;
        for (const v of visible) for (const l of v.rows.levels) for (const t of texts(l)) longest = Math.max(longest, t.length);
        return longest;
      };
      const fit = (room: number, longest: number) => Math.min(FONT_MAX, rowPx - 2, room / (digit * longest));
      const pairRoom = cellCss / 2 - narrowGap - margin, signed = (v: number) => (v > 0 ? "+" : "") + tight(v);
      let format: ((v: number) => string) | null = null, numbers: Numbers = "none", font = 0, longest = 1;
      if (spacing >= TEXT_FROM_PX) {
        if ((font = fit(pairRoom, (longest = longestOf((l) => [compact(l.bid), compact(l.ask)])))) >= FONT_FULL) [format, numbers] = [compact, "both"];
        else if ((font = fit(pairRoom, (longest = longestOf((l) => [tight(l.bid), tight(l.ask)])))) >= FONT_MIN) [format, numbers] = [tight, "both"];
        else if ((font = fit(cellCss - 2 * margin, (longest = longestOf((l) => [signed(l.delta)])))) >= FONT_MIN) [format, numbers] = [signed, "delta"];
      }
      if (numbers !== this.numbers) { this.numbers = numbers; this.onRows(size, numbers); }
      // With room to spare the two numbers sit either side of a "×"; otherwise just a small gap.
      const wideGap = font * digit * 0.5 + 3, times = numbers === "both" && pairRoom + narrowGap - longest * digit * font >= wideGap;
      const gapCss = times ? wideGap : narrowGap;
      // Numbers need calm cells; without numbers the colour carries everything.
      const tint = format ? 0.5 : 1.6;
      // For the check script: what is drawn (number size in CSS pixels, which numbers, rows combined, bar width).
      chart.chartElement().dataset.footprint = `${font.toFixed(1)} ${numbers}${format === tight ? "-short" : ""} ${factor} ${spacing.toFixed(0)}`;
      ctx.textBaseline = "middle";

      for (const { bar, centre, rows } of visible) {
        const left = Math.round((centre - half) * hr), right = Math.round((centre + half) * hr);
        const candleWidth = Math.max(2, Math.round(candleCss * hr)), x0 = left + candleWidth + Math.round(2 * hr), width = right - x0;
        const now: Ohlc = this.tip?.time === bar.time ? this.tip : bar;

        // The candle underneath gives way to the cells.
        const top = y(Math.max(now.high, rows.levels[0]!.price + size)), floor = y(Math.min(now.low, rows.levels[rows.levels.length - 1]!.price));
        if (top === null || floor === null) continue;
        ctx.fillStyle = palette.surface;
        ctx.fillRect(left - 1, Math.round(top * vr) - 1, right - left + 2, Math.round((floor - top) * vr) + 2);

        const flags = numbers === "both" ? imbalances(rows.levels, size) : [];
        rows.levels.forEach((level, i) => {
          const a = y(level.price + size), b = y(level.price);
          if (a === null || b === null) return;
          const y0 = Math.round(a * vr) + 1, height = Math.max(1, Math.round(b * vr) - y0);
          ctx.fillStyle = cellColor({ ...level, isPoc: false }, maxTotal, tint);
          ctx.fillRect(x0, y0, width, height);
          if (level.price === rows.poc) {
            const line = Math.max(1, Math.round(1.5 * hr));
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = line;
            ctx.strokeRect(x0 + line / 2, y0 + line / 2, width - line, Math.max(1, height - line));
          }
          if (!format) return;
          const middle = x0 + width / 2, line = y0 + height / 2, gap = gapCss * hr;
          const write = (text: string, x: number, align: CanvasTextAlign, strong: boolean, colour: string) => {
            ctx.font = `${strong ? 700 : 500} ${Math.round(font * vr)}px ${fonts.mono}`;
            ctx.fillStyle = colour;
            ctx.textAlign = align;
            ctx.fillText(text, x, line);
          };
          if (numbers === "delta") { write(format(level.delta), middle, "center", false, palette.text); return; }
          const flag = flags[i]!;
          write(format(level.bid), middle - gap, "right", flag.sell, flag.sell ? palette.down : palette.text);
          write(format(level.ask), middle + gap, "left", flag.buy, flag.buy ? palette.up : palette.text);
          if (times) write("×", middle, "center", false, palette.muted);
        });

        // Thin candle at the left edge: wick high-low, body open-close.
        const high = y(now.high), low = y(now.low), open = y(now.open), close = y(now.close);
        if (high === null || low === null || open === null || close === null) continue;
        ctx.fillStyle = now.close >= now.open ? palette.up : palette.down;
        const wick = Math.max(1, Math.round(hr));
        ctx.fillRect(left + Math.round((candleWidth - wick) / 2), Math.round(high * vr), wick, Math.max(1, Math.round((low - high) * vr)));
        ctx.fillRect(left, Math.round(Math.min(open, close) * vr), candleWidth, Math.max(1, Math.round(Math.abs(close - open) * vr)));
      }
      ctx.restore();
    });
  }
}
