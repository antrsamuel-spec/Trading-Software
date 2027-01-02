/** Footprint cells drawn over the candles of the normal chart (D-131, D-139): zoomed in, each candle with trades opens into
 * price rows tinted by who was aggressive there, with sold × bought volume written in; zoomed out it is an ordinary candle.
 * Like professional order-flow platforms, rows too thin for numbers are combined on screen, the numbers shrink and shorten
 * to fit narrow candles, and diagonal imbalances are written in bold buyer or seller colour. */
import { backing } from "./backing";
import { bars, clusters, columns, singlePrints, split, valueArea, type CellShape } from "./footprintShapes";
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";

import type { FootprintBar } from "../api";
import { cellColor, compact, exact, imbalances, type MergedBar, mergeFactor, mergeRows, runs, tight } from "../footprintGrid";
import { fonts, palette, rgba } from "../theme";
import { footprintModel } from "./footprintSettings";
import type { Look, Value } from "./look";
import type { Ohlc } from "./style";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];

/** Width of one bar on screen from which the cells replace the candle, and from which numbers are tried. */
export const CELLS_FROM_PX = 14, TEXT_FROM_PX = 24;
/** Width of a bar when a footprint chart opens: wide enough for numbers. */
export const OPEN_BAR_PX = 58;
/** Rows are combined on screen until one is at least this tall (CSS pixels), so a number fits in it. */
export const ROW_PX = 10;
/** Above this number size the full numbers are written; smaller, they are shortened (CSS pixels). */
const FONT_FULL = 8.5;
/** Which numbers the cells hold: sold × bought, only the delta of each row (narrow candles), or none. */
export type Numbers = "both" | "delta" | "total" | "none";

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
  private look: Look = {};
  private singles: { factor: number; bars: readonly FootprintBar[]; map: Map<number, Set<number>> } | null = null;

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

  /** What the footprint's boxes say (D-171). */
  setLook(look: Look): void {
    this.look = look;
    this.requestUpdate?.();
  }

  private opt<T extends Value>(key: string): T { return footprintModel.value(this.look, key) as T; }

  /** The forming candle as it glides: its thin candle beside the cells moves with it. */
  setTip(tip: Ohlc | null): void { this.tip = tip; }

  /** True when bars are wide enough for cells. */
  opened(): boolean { return (this.chart?.timeScale().options().barSpacing ?? 0) >= this.opt<number>("foot.fromPx"); }

  /** The candles that are drawn as cells now: the chart's own candle is hidden for them (D-193). */
  covers(): ReadonlySet<number> { return new Set(this.opened() ? this.bars.filter((b) => b.levels.length).map((b) => b.time) : []); }

  /** The price range of one row as drawn now. */
  shownRowSize(): number { return this.rowSize * this.factor; }

  /** A bar's rows as drawn now (combined when zoomed out). */
  rows(bar: FootprintBar): MergedBar {
    let m = this.merged.get(bar);
    if (!m) { m = this.factor === 1 ? { levels: bar.levels, poc: bar.poc } : mergeRows(bar, this.shownRowSize()); this.merged.set(bar, m); }
    return m;
  }

  /** Single prints of every loaded candle, worked out again when the candles or the row size change. */
  private singlePrints(): Map<number, Set<number>> {
    if (this.singles?.factor !== this.factor || this.singles.bars !== this.bars)
      this.singles = { factor: this.factor, bars: this.bars, map: singlePrints(this.bars.map((b) => ({ time: b.time, levels: this.rows(b).levels })), this.shownRowSize()) };
    return this.singles.map;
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
    if (spacing < this.opt<number>("foot.fromPx") || !range) return;
    const y = (price: number) => series.priceToCoordinate(price);

    // Rows as tall as a number needs: combine 1, 2, 5, 10 ... rows on screen.
    const ref = this.bars[this.bars.length - 1]!.close, a0 = y(ref + this.rowSize), b0 = y(ref);
    if (a0 === null || b0 === null) return;
    const factor = mergeFactor(Math.abs(b0 - a0), this.opt<number>("foot.rowPx"));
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
      const candleShown = this.opt<boolean>("foot.candleShow");
      const extras = [this.opt<string>("foot.col2"), this.opt<string>("foot.col3")].filter((c) => c !== "off");
      const half = spacing * 0.48, candleCss = candleShown ? Math.max(2, Math.min(this.opt<number>("foot.candleWidth"), spacing * 0.07)) : 0;
      const content = this.opt<string>("foot.content"), length = this.opt<string>("foot.format"), rounded = this.opt<boolean>("foot.round");
      const fontMin = this.opt<number>("foot.fontMin"), fontMax = Math.max(fontMin, this.opt<number>("foot.fontMax"));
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
      const fit = (room: number, longest: number) => Math.min(fontMax, rowPx - 2, room / (digit * longest));
      const long = rounded ? compact : exact, short = rounded ? tight : exact;
      // The profile beside each candle, and its figures. Within the slider's ordinary widths both stay inside their own candle:
      // where it is too narrow for the figures, they wait for a closer view.
      const side = this.opt<"off" | "left" | "right">("foot.profile"), share = this.opt<number>("foot.profileShare");
      const ofDelta = this.opt<string>("foot.profileShows") === "delta", numbersAt = this.opt<"off" | "left" | "right">("foot.profileNumbers");
      const profileText = (l: MergedBar["levels"][number]) => (ofDelta && l.delta > 0 ? "+" : "") + long(ofDelta ? l.delta : l.total);
      const profileFont = side !== "off" && numbersAt !== "off" && rowPx - 1 >= fontMin ? Math.min(fontMax, rowPx - 1) : 0;
      const slot = 2 * half - candleCss - 2, numberWidth = profileFont ? longestOf((l) => [profileText(l)]) * digit * profileFont + 5 : 0;
      const numbersFit = profileFont > 0 && (share > 60 || slot * share / 100 + numberWidth <= slot * 0.75);
      const profileRoom = numbersFit ? Math.round(numberWidth * hr) : 0;
      // What the profile takes is not there for the cells: their figures are sized for what is left. The first column takes
      // two parts of that width, each extra one part.
      const taken = side === "off" ? 0 : Math.min(slot * share / 100 + (numbersFit ? numberWidth : 0), slot * (numbersFit ? 0.75 : 0.6));
      const cellCss = (slot - taken) * 2 / (2 + extras.length);
      // Drawn after every candle's cells, so that a long profile stays in front of the neighbour it reaches over.
      const profiles: (() => void)[] = [];
      const pairRoom = cellCss / 2 - narrowGap - margin, signed = (v: number) => (v > 0 ? "+" : "") + short(v);
      let format: ((v: number) => string) | null = null, numbers: Numbers = "none", font = 0, longest = 1;
      // The longer wording of a number is tried first, then the shorter one, as far as the chosen length allows.
      const wordings = (long: (v: number) => string, short: (v: number) => string) =>
        length === "full" ? [[long, fontMin] as const] : length === "short" ? [[short, fontMin] as const]
          : [[long, Math.max(fontMin, Math.min(FONT_FULL, fontMax))] as const, [short, fontMin] as const];
      const attempt = (room: number, texts: (f: (v: number) => string) => (l: MergedBar["levels"][number]) => string[], long: (v: number) => string, short: (v: number) => string, kind: Numbers) => {
        for (const [f, least] of wordings(long, short)) {
          const size = fit(room, (longest = longestOf(texts(f))));
          if (size >= least) { [format, numbers, font] = [f, kind, size]; return true; }
        }
        return false;
      };
      if (spacing >= this.opt<number>("foot.textFromPx") && content !== "off") {
        const pair = () => attempt(pairRoom, (f) => (l) => [f(l.bid), f(l.ask)], long, short, "both");
        const one = (kind: "delta" | "total") => attempt(cellCss - 2 * margin, (f) => (l) => [kind === "delta" ? f(l.delta) : f(l.total)],
          kind === "delta" ? (v) => (v > 0 ? "+" : "") + long(v) : long, kind === "delta" ? signed : short, kind);
        if (content === "delta" || content === "total") one(content);
        else if (!pair() && content === "auto") attempt(cellCss - 2 * margin, () => (l) => [signed(l.delta)], signed, signed, "delta");
      }
      if (numbers !== this.numbers) { this.numbers = numbers; this.onRows(size, numbers); }
      // With room to spare the two numbers sit either side of a "×"; otherwise just a small gap.
      const wideGap = font * digit * 0.5 + 3, times = this.opt<boolean>("foot.times") && (numbers as Numbers) === "both" && pairRoom + narrowGap - longest * digit * font >= wideGap;
      const gapCss = times ? wideGap : narrowGap;
      // Numbers need calm cells; without numbers the colour carries everything.
      const colorBy = this.opt<string>("foot.colorBy"), tint = (format ? 0.5 : 1.6) * (this.opt<number>("foot.strength") / 100);
      const own = (key: string, themed: string) => this.opt<string>(key) || themed;
      const up = own("foot.up", palette.up), down = own("foot.down", palette.down);
      const colours = { up, down, neutral: own("foot.neutral", palette.neutral) };
      const balanced = this.opt<number>("foot.balanced") / 100, textColour = own("foot.textColor", palette.text);
      const imbShow = this.opt<boolean>("foot.imb"), ratio = this.opt<number>("foot.imbRatio"), imbBold = this.opt<boolean>("foot.imbBold");
      const imbBuy = own("foot.imbBuy", palette.up), imbSell = own("foot.imbSell", palette.down), imbFill = this.opt<boolean>("foot.imbFill");
      const stack = Number(this.opt<string>("foot.imbStack")) || 0, imbLeast = maxTotal * (this.opt<number>("foot.imbMin") / 100);
      const written = maxTotal * (this.opt<number>("foot.minShare") / 100);
      const shape = this.opt<CellShape>("foot.shape"), perCandle = this.opt<string>("foot.scale") === "candle";
      const profileColour = own("foot.profileColor", palette.neutral);
      const vaShow = this.opt<boolean>("foot.va"), vaStyle = this.opt<string>("foot.vaStyle"), vaColour = own("foot.vaColor", palette.accent);
      const busiestRow = (rows: MergedBar) => rows.levels.reduce((m, l) => Math.max(m, l.total), 0);
      const busiestSide = (rows: MergedBar) => rows.levels.reduce((m, l) => Math.max(m, l.bid, l.ask), 0);
      const screenRow = visible.reduce((m, v) => Math.max(m, busiestRow(v.rows)), 0), screenSide = visible.reduce((m, v) => Math.max(m, busiestSide(v.rows)), 0);
      const singles = this.opt<boolean>("foot.single") ? this.singlePrints() : null, singleColour = own("foot.singleColor", palette.text);
      const cluster = this.opt<boolean>("foot.cluster"), clusterColour = own("foot.clusterColor", palette.orange);
      chart.chartElement().dataset.footprintExtra = `${extras.join("+") || "off"} ${singles ? [...singles.values()].reduce((n, s) => n + s.size, 0) : "off"} ${cluster ? "clusters" : "off"}`;
      chart.chartElement().dataset.footprintShape = `${shape} ${side} ${vaShow ? this.opt<number>("foot.vaShare") : "off"}`;
      chart.chartElement().dataset.footprintProfile = `${side === "off" ? 0 : share} ${numbersFit ? numbersAt : "off"} ${rounded ? "rounded" : "exact"}`;
      // For the check script: what is drawn (number size in CSS pixels, which numbers, rows combined, bar width).
      chart.chartElement().dataset.footprint = `${font.toFixed(1)} ${numbers}${format === tight ? "-short" : ""} ${factor} ${spacing.toFixed(0)}`;
      ctx.textBaseline = "middle";
      // Only what is drawn covers the grid lines: a solid patch under each cell and bar, nothing around them.
      const back = backing(chart);
      const patch = (x: number, y: number, w: number, h: number) => { const alpha = ctx.globalAlpha; ctx.globalAlpha = 1; ctx.fillStyle = back; ctx.fillRect(x, y, w, h); ctx.globalAlpha = alpha; };

      // Two turns: first the ground under every candle's rows, so that no grid line shows between the figures, in the gaps
      // between rows or under a long profile; then the candles, which lie over it and over their neighbours' profiles.
      for (const ground of [true, false]) for (const { bar, centre, rows } of visible) {
        const left = Math.round((centre - half) * hr), right = Math.round((centre + half) * hr);
        const candleWidth = candleShown ? Math.max(2, Math.round(candleCss * hr)) : 0, start = left + candleWidth + Math.round(2 * hr);
        const { cells, profile, numbers: figures } = split(start, right - start, side, share, profileRoom, numbersAt === "right" ? "right" : "left"), [first, ...beside] = columns(cells.x, cells.w, extras.length, Math.max(1, Math.round(2 * hr))), x0 = first!.x, width = first!.w;
        const single = singles?.get(bar.time);
        const most = perCandle ? busiestRow(rows) : screenRow, mostSide = perCandle ? busiestSide(rows) : screenSide;
        const area = vaShow ? valueArea(rows.levels, this.opt<number>("foot.vaShare")) : null;
        // The longest delta of the candle fills the profile when it shows delta.
        const mostShown = ofDelta ? rows.levels.reduce((m, l) => Math.max(m, Math.abs(l.delta)), 0) : busiestRow(rows);
        const now: Ohlc = this.tip?.time === bar.time ? this.tip : bar;

        const flags = imbShow ? imbalances(rows.levels, size, ratio).map((f, i) => ({ buy: f.buy && rows.levels[i]!.ask >= imbLeast, sell: f.sell && rows.levels[i]!.bid >= imbLeast })) : [];
        const stacked = stack ? { buy: runs(rows.levels, size, flags.map((f) => f.buy), stack), sell: runs(rows.levels, size, flags.map((f) => f.sell), stack) } : null;
        rows.levels.forEach((level, i) => {
          const a = y(level.price + size), b = y(level.price);
          if (a === null || b === null) return;
          if (ground) {
            const top = Math.round(a * vr), tall = Math.round(b * vr) - top, end = beside.length ? beside[beside.length - 1]!.x + beside[beside.length - 1]!.w : x0 + width;
            patch(x0, top, end - x0, tall);
            if (profile && mostShown > 0) {
              const length = Math.round(profile.w * (ofDelta ? Math.abs(level.delta) : level.total) / mostShown);
              patch(side === "left" ? profile.x + profile.w - length : profile.x, top, length, tall);
              if (figures) patch(figures.x, top, figures.w, tall);
            }
            return;
          }
          const y0 = Math.round(a * vr) + 1, height = Math.max(1, Math.round(b * vr) - y0);
          if (colorBy !== "none") {
            const cell = cellColor({ ...level, isPoc: false }, maxTotal, tint, colours, colorBy === "volume" ? Infinity : balanced);
            const outside = !!area && vaStyle !== "lines" && (i < area[0] || i > area[1]);
            ctx.globalAlpha = outside ? 0.35 : 1;
            for (const bar of bars(shape, level, most, mostSide, x0, width)) {
              // Facing sides carry their own colour; a box or a bar the colour of the row.
              ctx.fillStyle = bar.side === "both" ? cell : rgba(bar.side === "buy" ? up : down, Math.min(1, 0.45 * (this.opt<number>("foot.strength") / 100)));
              ctx.fillRect(bar.x, y0, bar.w, height);
            }
            ctx.globalAlpha = 1;
          }
          if (profile && mostShown > 0) profiles.push(() => {
            const value = ofDelta ? Math.abs(level.delta) : level.total, length = Math.round(profile.w * value / mostShown);
            const from = side === "left" ? profile.x + profile.w - length : profile.x;   // it grows away from the cells
            // Long bars over a neighbour are thinner in colour, so that what they cross can still be read.
            const strong = share > 60 ? 0.35 : 0.7;
            ctx.fillStyle = ofDelta ? rgba(level.delta >= 0 ? up : down, strong + 0.05) : rgba(profileColour, strong);
            ctx.fillRect(from, y0, length, height);
            if (!figures) return;
            const text = profileText(level), atLeft = numbersAt === "left", x = atLeft ? figures.x + figures.w - 2 * hr : figures.x + 3 * hr;
            ctx.font = `500 ${Math.round(profileFont * vr)}px ${fonts.mono}`;
            ctx.fillStyle = textColour;
            ctx.textAlign = atLeft ? "right" : "left";
            ctx.fillText(text, x, y0 + height / 2);
          });
          // Stacked imbalances: a bar at the buyers' (right) or sellers' (left) edge of the cells.
          const bar3 = Math.max(2, Math.round(3 * hr));
          if (stacked?.buy[i]) { ctx.fillStyle = imbBuy; ctx.fillRect(x0 + width - bar3, y0, bar3, height); }
          if (stacked?.sell[i]) { ctx.fillStyle = imbSell; ctx.fillRect(x0, y0, bar3, height); }
          if (level.price === rows.poc && this.opt<boolean>("foot.pocShow")) {
            const line = Math.max(1, Math.round(this.opt<number>("foot.pocWidth") * hr));
            ctx.strokeStyle = own("foot.pocColor", palette.accent);
            ctx.lineWidth = line;
            ctx.strokeRect(x0 + line / 2, y0 + line / 2, width - line, Math.max(1, height - line));
          }
          // The extra columns: each tinted by what it shows, with its number when it fits.
          extras.forEach((kind, k) => {
            const c = beside[k]!, value = kind === "delta" ? level.delta : kind === "bid" ? level.bid : kind === "ask" ? level.ask : level.total;
            const of = maxTotal > 0 ? Math.min(1, Math.abs(value) / maxTotal) : 0;
            if (colorBy !== "none") {
              ctx.fillStyle = rgba(kind === "total" ? colours.neutral : kind === "bid" || value < 0 ? down : up, Math.min(1, (0.08 + 0.55 * of) * (this.opt<number>("foot.strength") / 100)));
              ctx.fillRect(c.x, y0, c.w, height);
            }
            if (!font || level.total < written) return;
            const text = (kind === "delta" && value > 0 ? "+" : "") + long(value);
            ctx.font = `500 ${Math.round(font * vr)}px ${fonts.mono}`;
            if (ctx.measureText(text).width > c.w - 2 * hr) return;
            ctx.fillStyle = textColour;
            ctx.textAlign = "center";
            ctx.fillText(text, c.x + c.w / 2, y0 + height / 2);
          });
          if (single?.has(level.price)) {
            const line = Math.max(1, Math.round(1.5 * hr));
            ctx.strokeStyle = singleColour;
            ctx.lineWidth = line;
            ctx.setLineDash([3 * hr, 2 * hr]);
            ctx.strokeRect(x0 + line / 2, y0 + line / 2, width - line, Math.max(1, height - line));
            ctx.setLineDash([]);
          }
          if (!format || level.total < written) return;
          const middle = x0 + width / 2, line = y0 + height / 2, gap = gapCss * hr;
          const write = (text: string, x: number, align: CanvasTextAlign, strong: boolean, colour: string) => {
            ctx.font = `${strong ? 700 : 500} ${Math.round(font * vr)}px ${fonts.mono}`;
            ctx.fillStyle = colour;
            ctx.textAlign = align;
            ctx.fillText(text, x, line);
          };
          if (numbers !== "both") { write(format(numbers === "delta" ? level.delta : level.total), middle, "center", false, textColour); return; }
          const flag = flags[i] ?? { buy: false, sell: false };
          if (imbFill) for (const [on, colour, from] of [[flag.sell, imbSell, x0], [flag.buy, imbBuy, middle]] as const)
            if (on) { ctx.fillStyle = rgba(colour, 0.35); ctx.fillRect(from, y0, width / 2, height); }
          write(format(level.bid), middle - gap, "right", flag.sell && imbBold, flag.sell ? imbSell : textColour);
          write(format(level.ask), middle + gap, "left", flag.buy && imbBold, flag.buy ? imbBuy : textColour);
          if (times) write("×", middle, "center", false, palette.muted);
        });

        if (ground) continue;
        if (cluster) for (const [from, to] of clusters(rows.levels, size, this.opt<number>("foot.clusterTimes"), this.opt<number>("foot.clusterRows"))) {
          const a = y(rows.levels[to]!.price + size), b = y(rows.levels[from]!.price);
          if (a === null || b === null) continue;
          const line = Math.max(1, Math.round(2 * hr));
          ctx.strokeStyle = clusterColour;
          ctx.lineWidth = line;
          ctx.strokeRect(x0 - line / 2, Math.round(a * vr), width + line, Math.round((b - a) * vr));
        }

        if (area && vaStyle !== "dim") {
          const top = y(rows.levels[area[0]]!.price + size), floor = y(rows.levels[area[1]]!.price);
          if (top !== null && floor !== null) {
            const line = Math.max(1, Math.round(hr));
            ctx.fillStyle = vaColour;
            ctx.fillRect(x0, Math.round(top * vr), width, line);
            ctx.fillRect(x0, Math.round(floor * vr) - line, width, line);
          }
        }

        // Thin candle at the left edge: wick high-low, body open-close.
        const high = y(now.high), low = y(now.low), open = y(now.open), close = y(now.close);
        if (!candleShown || high === null || low === null || open === null || close === null) continue;
        ctx.fillStyle = now.close >= now.open ? up : down;
        const wick = Math.max(1, Math.round(hr));
        ctx.fillRect(left + Math.round((candleWidth - wick) / 2), Math.round(high * vr), wick, Math.max(1, Math.round((low - high) * vr)));
        ctx.fillRect(left, Math.round(Math.min(open, close) * vr), candleWidth, Math.max(1, Math.round(Math.abs(close - open) * vr)));
      }
      for (const draw of profiles) draw();
      ctx.restore();
    });
  }
}
