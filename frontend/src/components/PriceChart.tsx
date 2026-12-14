import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  PriceScaleMode,
  LineStyle,
  type CandlestickData,
  type IChartApi,
  type ISeriesApi,
  type IPriceLine,
  type ISeriesMarkersPluginApi,
  type SeriesType,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Annotations } from "../academy/demos";
import type { Bar, BarsResponse, BookSample, SymbolInfo } from "../api";
import { AnnotationLayer } from "../chart/annotate";
import { HeatmapLayer, type HeatCell } from "../chart/heatmapLayer";
import { computeIndicator, DEF, DEFAULT_INDICATORS, indicatorTitle, overlayColour, type IndicatorConfig,
  type IndicatorOutput } from "../chart/indicators";
import { rollMarkers } from "../chart/markers";
import { SessionShade } from "../chart/sessionShade";
import { continuing, type CandleFeed } from "../live/candleFeed";
import { formatFull, formatTick, pricePrecision, type Zone } from "../format";
import { usePid } from "../ids";
import { addDrawing, DrawingLayer, drawingsFor, logicalToTime, newId, ONE_CLICK, removeDrawing, subscribeDrawings, type Drawing,
  type DrawKind, type Point, type Tool } from "../chart/drawings";
import { addAlarm, removeAlarm, subscribeAlarms, waitingAlarms } from "../live/alarms";
import { DEFAULT_STYLE, heikinAshi, type ChartStyle, type Ohlc } from "../chart/style";
import { chartLayout, crosshairColors, palette, rgba, useThemeVersion, type TokenKey } from "../theme";
import { formatGex } from "./GammaPanel";
import { safeUpdate } from "../chart/safeUpdate";

const provisionalColor = () => rgba(palette.neutral, 0.45);
const INITIAL_VISIBLE_BARS = 300;
/** Default share of the height: the price pane 4, each indicator pane 1 (D-097). */
export const PRICE_PANE_STRETCH = 4;

interface Props {
  payload: BarsResponse | null;
  symbol: SymbolInfo | undefined;
  zone: Zone;
  keepView: boolean;
  levels?: { price: number; title: string; color: string }[];
  /** Academy demonstration drawn on top (D-090); `annotationKey` changes once per demonstration. */
  annotations?: Annotations | null;
  annotationKey?: string | null;
  /** Liquidity heatmap behind the candles (D-096); empty when off. */
  heatmap?: { cells: HeatCell[]; sample: BookSample | null } | null;
  /** The forming bar, trade by trade (D-099) */
  live?: CandleFeed | null;
  /** Overlays and indicator panes (D-097). Volume is one of them. */
  indicators?: IndicatorConfig[];
  /** Stored pane heights as stretch factors: "price" and each pane indicator's id. */
  paneSizes?: Record<string, number>;
  /** Called after the user drags a pane divider. */
  onPaneSizes?: (sizes: Record<string, number>) => void;
  /** Candle style, price scale, crosshair and grid (D-107) */
  chartStyle?: ChartStyle;
  /** Changes once per press of "Fit": show all loaded bars, price scale back to automatic. */
  fitKey?: number;
  /** Drawing tool in use (D-108); drawings and alarms belong to the market `symbol`. */
  tool?: Tool;
  /** Called after a drawing is placed, so the toolbar can go back to the cursor. */
  onToolDone?: () => void;
}

interface Handles {
  chart: IChartApi;
  candles: ISeriesApi<"Candlestick">;
  shade: SessionShade;
  markers: ISeriesMarkersPluginApi<Time>;
  layer: AnnotationLayer;
  heat: HeatmapLayer;
  draw: DrawingLayer;
}

/** The chart series of one indicator, in the order of its output (lines, then the histogram). */
interface Drawn { id: string; pane: number; series: ISeriesApi<SeriesType>[]; levels: IPriceLine[] }

function candleStyle(style: ChartStyle) {
  const hollow = style.candle === "hollow";
  return { upColor: hollow ? rgba(palette.up, 0) : palette.up, downColor: palette.down, wickUpColor: palette.up, wickDownColor: palette.down,
    borderVisible: hollow, borderUpColor: palette.up, borderDownColor: palette.down };
}

const SCALE_MODE = { normal: PriceScaleMode.Normal, log: PriceScaleMode.Logarithmic, percent: PriceScaleMode.Percentage } as const;

function candle(bar: Bar): CandlestickData<UTCTimestamp> {
  const point: CandlestickData<UTCTimestamp> = {
    time: bar.time as UTCTimestamp,
    open: bar.open,
    high: bar.high,
    low: bar.low,
    close: bar.close,
  };
  return bar.provisional ? { ...point, color: provisionalColor(), wickColor: provisionalColor() } : point;
}

const SESSION_NAMES: Record<string, string> = { rth: "RTH", eth: "Overnight", closed: "Closed", continuous: "24/7", day: "Trading day" };

/** Pane indicators in drawing order: pane 1, 2, ... below the price pane. */
export function paneIndicators(indicators: readonly IndicatorConfig[]): IndicatorConfig[] {
  return indicators.filter((c) => DEF[c.kind]?.placement === "pane");
}

/** Pane heights -> stretch factors keyed by "price" and indicator id (rounded; they only matter relative to each other). */
export function sizesFromHeights(heights: readonly number[], ids: readonly string[]): Record<string, number> {
  const total = heights.reduce((a, b) => a + b, 0) || 1;
  const out: Record<string, number> = {};
  ids.forEach((id, i) => { out[id] = Math.max(0.05, Math.round(((heights[i] ?? 0) / total) * 1000) / 100); });
  return out;
}

export function PriceChart({ payload, symbol, zone, keepView, levels, annotations = null, annotationKey = null, heatmap = null,
  live = null, indicators = DEFAULT_INDICATORS, paneSizes, onPaneSizes, chartStyle = DEFAULT_STYLE, fitKey = 0,
  tool = "none", onToolDone }: Props) {
  const toolRef = useRef<Tool>(tool);
  toolRef.current = tool;
  const tickRef = useRef(symbol?.tick_size ?? 0);
  tickRef.current = symbol?.tick_size ?? 0;
  const symbolRef = useRef(symbol?.symbol);
  symbolRef.current = symbol?.symbol;
  const doneRef = useRef(onToolDone);
  doneRef.current = onToolDone;
  /** First point of a trend line or box being placed. */
  const anchor = useRef<Point | null>(null);
  const timesRef = useRef<number[]>([]);
  const pid = usePid();
  const lines = useRef<IPriceLine[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const handles = useRef<Handles | null>(null);
  const drawn = useRef<Drawn[]>([]);
  const zoneRef = useRef(zone);
  const barsByTime = useRef(new Map<number, Bar>());
  const styleRef = useRef(chartStyle);
  styleRef.current = chartStyle;
  /** Heikin-Ashi candles drawn so far, by time: the next one starts from the previous one. */
  const haByTime = useRef(new Map<number, Ohlc>());
  /** Bars as drawn: real candles, or Heikin-Ashi ones built from them. */
  const display = (bars: readonly Bar[]): CandlestickData<UTCTimestamp>[] => {
    if (styleRef.current.candle !== "heikin") return bars.map(candle);
    const ha = heikinAshi(bars);
    haByTime.current = new Map(ha.map((x) => [x.time, x]));
    return ha.map((x, i) => ({ ...candle(bars[i]!), open: x.open, high: x.high, low: x.low, close: x.close }));
  };
  const displayOne = (bar: Bar, step: number): CandlestickData<UTCTimestamp> => {
    if (styleRef.current.candle !== "heikin") return candle(bar);
    const x = heikinAshi([bar], haByTime.current.get(bar.time - step) ?? null)[0]!;
    haByTime.current.set(bar.time, x);
    return { ...candle(bar), open: x.open, high: x.high, low: x.low, close: x.close };
  };
  const indexByTime = useRef(new Map<number, number>());
  const [hovered, setHovered] = useState<Bar | null>(null);
  const [hoverCell, setHoverCell] = useState<HeatCell | null>(null);
  const [paneTops, setPaneTops] = useState<number[]>([]);
  const themeVersion = useThemeVersion();
  const sizesRef = useRef(paneSizes);
  const onSizesRef = useRef(onPaneSizes);
  sizesRef.current = paneSizes;
  onSizesRef.current = onPaneSizes;

  zoneRef.current = zone;
  const digits = symbol ? pricePrecision(symbol.tick_size) : 2;
  const panes = useMemo(() => paneIndicators(indicators), [indicators]);
  const overlays = useMemo(() => indicators.filter((c) => DEF[c.kind]?.placement === "overlay"), [indicators]);
  // Which series exist depends only on the list of indicators, not on their parameters or the data.
  const structure = indicators.map((c) => `${c.id}:${c.kind}`).join(",");

  const outputs = useMemo(() => {
    const bars = payload?.bars ?? [];
    const out = new Map<string, IndicatorOutput>();
    for (const c of indicators) out.set(c.id, computeIndicator(c, bars, payload?.interval ?? "5m", symbol?.always_open ?? true, digits));
    return out;
  }, [payload, indicators, symbol?.always_open, digits]);

  /** Where each pane starts (pixels from the top), for the pane labels. */
  const measure = () => {
    const h = handles.current;
    if (!h) return;
    const heights = h.chart.panes().map((p) => p.getHeight());
    const tops: number[] = [];
    let y = 0;
    for (const height of heights) { tops.push(y); y += height + 1; }
    setPaneTops(tops);
  };

  useEffect(() => {
    if (!container.current) return;
    const el = container.current;
    const chart = createChart(el, {
      autoSize: true,
      ...chartLayout(),
      crosshair: { mode: CrosshairMode.Normal, ...crosshairColors() },
      timeScale: {
        borderColor: palette.border,
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: (time: Time, type: number) => formatTick(time as number, type, zoneRef.current),
      },
      localization: { timeFormatter: (time: Time) => formatFull(time as number, zoneRef.current) },
    });
    const candles = chart.addSeries(
      CandlestickSeries,
      { upColor: palette.up, downColor: palette.down, wickUpColor: palette.up, wickDownColor: palette.down, borderVisible: false },
      0,
    );
    const shade = new SessionShade();
    candles.attachPrimitive(shade);
    const heat = new HeatmapLayer();
    candles.attachPrimitive(heat);
    const markers = createSeriesMarkers(candles, []);
    const draw = new DrawingLayer();
    candles.attachPrimitive(draw);
    /** The chart point under the mouse: time placed between bars, price from the price axis. */
    const pointAt = (x: number, y: number): Point | null => {
      const logical = chart.timeScale().coordinateToLogical(x);
      const time = logical === null ? null : logicalToTime(timesRef.current, logical);
      const price = candles.coordinateToPrice(y);
      return time === null || price === null ? null : { time, price };
    };
    // Clicks are read from the page, not from the chart library: it drops a second click that follows the
    // first within about half a second, which breaks two-click drawings (F-075). A drag (panning) is not a click.
    const onChartClick = (param: { point?: { x: number; y: number }; paneIndex?: number }) => {
      const t = toolRef.current, sym = symbolRef.current;
      if (t === "none" || !sym || !param.point || (param.paneIndex ?? 0) !== 0) return;
      if (t === "erase") {
        const hit = draw.hit(param.point.x, param.point.y);
        if (hit?.type === "drawing") removeDrawing(sym, hit.id);
        if (hit?.type === "alarm") removeAlarm(hit.id);
        return;
      }
      const p = pointAt(param.point.x, param.point.y);
      if (!p) return;
      if (ONE_CLICK.includes(t as DrawKind)) { addDrawing(sym, { id: newId(), kind: t as DrawKind, a: p }); doneRef.current?.(); return; }
      if (t === "alarm") {
        const times = timesRef.current;
        const last = barsByTime.current.get(times[times.length - 1] ?? -1);
        const tick = tickRef.current;
        const price = tick > 0 ? Math.round(p.price / tick) * tick : p.price;
        if (last && price > 0) { addAlarm(sym, Number(price.toFixed(12)), last.close); doneRef.current?.(); }
        return;
      }
      if (!anchor.current) { anchor.current = p; return; }
      addDrawing(sym, { id: newId(), kind: t, a: anchor.current, b: p });
      anchor.current = null;
      draw.setPreview(null);
      doneRef.current?.();
    };
    let press: { x: number; y: number } | null = null;
    const onPress = (e: PointerEvent) => { press = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; };
    const onRelease = (e: PointerEvent) => {
      if (!press || e.button !== 0 || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4) return;
      press = null;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      // Only the price pane, left of the price axis.
      if (x > chart.timeScale().width() || y > (chart.panes()[0]?.getHeight() ?? 0)) return;
      onChartClick({ point: { x, y }, paneIndex: 0 });
    };
    el.addEventListener("pointerdown", onPress);
    el.addEventListener("pointerup", onRelease);
    chart.subscribeCrosshairMove((param) => {
      const t = toolRef.current;
      if (anchor.current && param.point && t !== "none" && t !== "alarm" && t !== "erase" && !ONE_CLICK.includes(t)) {
        const p = pointAt(param.point.x, param.point.y);
        if (p) draw.setPreview({ id: "preview", kind: t, a: anchor.current, b: p });
      }
      const bar = param.time !== undefined ? barsByTime.current.get(param.time as number) : undefined;
      setHovered(bar ?? null);
      const price = param.point ? candles.coordinateToPrice(param.point.y) : null;
      setHoverCell(bar && price !== null ? heat.cellAt(bar.time, price) : null);
    });
    const layer = new AnnotationLayer(chart, candles);
    handles.current = { chart, candles, shade, markers, layer, heat, draw };

    // After dragging a pane divider, remember the new heights (and move the pane labels).
    const onUp = () => window.setTimeout(() => {
      const h = handles.current;
      if (!h) return;
      measure();
      const heights = h.chart.panes().map((p) => p.getHeight());
      if (heights.length < 2) return;
      const ids = ["price", ...drawn.current.filter((d) => d.pane > 0).map((d) => d.id)];
      if (ids.length !== heights.length) return;
      const next = sizesFromHeights(heights, ids);
      // Compare shares of the height, not raw factors: a click without a drag changes nothing.
      const old = ids.map((id) => sizesRef.current?.[id] ?? (id === "price" ? PRICE_PANE_STRETCH : 1));
      const oldTotal = old.reduce((a, b) => a + b, 0), nextTotal = ids.reduce((a, id) => a + next[id]!, 0);
      if (ids.some((id, i) => Math.abs(old[i]! / oldTotal - next[id]! / nextTotal) > 0.01)) onSizesRef.current?.(next);
    }, 0);
    const onDown = () => window.addEventListener("pointerup", onUp, { once: true });
    el.addEventListener("pointerdown", onDown);
    const resize = new ResizeObserver(() => window.setTimeout(measure, 0));
    resize.observe(el);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerdown", onPress);
      el.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointerup", onUp);
      resize.disconnect();
      handles.current = null;
      drawn.current = [];
      chart.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-render axis labels when the display zone changes.
  useEffect(() => {
    handles.current?.chart.applyOptions({
      localization: { timeFormatter: (time: Time) => formatFull(time as number, zone) },
      timeScale: { tickMarkFormatter: (time: Time, type: number) => formatTick(time as number, type, zone) },
    });
  }, [zone]);

  // Indicator series: rebuilt only when indicators are added or removed (D-097).
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    for (const d of drawn.current) for (const s of d.series) h.chart.removeSeries(s);
    drawn.current = [];
    let pane = 0;
    for (const c of indicators) {
      const def = DEF[c.kind];
      if (!def) continue;
      const index = def.placement === "overlay" ? 0 : ++pane;
      const out = computeIndicator(c, [], "5m", true, 2);
      const series: ISeriesApi<SeriesType>[] = [];
      for (const _ of out.lines) {
        series.push(h.chart.addSeries(LineSeries, { lineWidth: 1, lastValueVisible: index > 0, priceLineVisible: false,
          crosshairMarkerVisible: false }, index));
      }
      if (out.histogram) {
        series.push(h.chart.addSeries(HistogramSeries, { lastValueVisible: false, priceLineVisible: false,
          priceFormat: c.kind === "volume" ? { type: "volume" } : { type: "price", precision: 2, minMove: 0.01 } }, index));
      }
      drawn.current.push({ id: c.id, pane: index, series, levels: [] });
    }
    const all = h.chart.panes();
    all[0]?.setStretchFactor(paneSizes?.price ?? PRICE_PANE_STRETCH);
    drawn.current.filter((d) => d.pane > 0).forEach((d) => all[d.pane]?.setStretchFactor(paneSizes?.[d.id] ?? 1));
    window.setTimeout(measure, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structure]);

  // Stored sizes changed elsewhere (another session restored, layout reset): apply them.
  useEffect(() => {
    const h = handles.current;
    if (!h || !paneSizes) return;
    const all = h.chart.panes();
    all[0]?.setStretchFactor(paneSizes.price ?? PRICE_PANE_STRETCH);
    drawn.current.filter((d) => d.pane > 0).forEach((d) => all[d.pane]?.setStretchFactor(paneSizes[d.id] ?? 1));
    window.setTimeout(measure, 0);
  }, [paneSizes]);

  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const bars = payload?.bars ?? [];
    const view = keepView ? h.chart.timeScale().getVisibleLogicalRange() : null;
    if (symbol) {
      h.candles.applyOptions({
        priceFormat: { type: "price", minMove: symbol.tick_size, precision: pricePrecision(symbol.tick_size) },
      });
    }
    h.candles.setData(display(bars));
    h.shade.setBars(bars);
    barsByTime.current = new Map(bars.map((b) => [b.time, b]));
    indexByTime.current = new Map(bars.map((b, i) => [b.time, i]));
    if (bars.length) {
      if (view) h.chart.timeScale().setVisibleLogicalRange(view);
      else h.chart.timeScale().setVisibleLogicalRange({ from: bars.length - INITIAL_VISIBLE_BARS, to: bars.length + 5 });
    }
    setHovered(null);
  }, [payload, symbol, keepView]);

  // Indicator data and colours: on new data, new parameters and theme changes (colours are read now, D-087).
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const bars = payload?.bars ?? [];
    let overlayIndex = 0;
    for (const d of drawn.current) {
      const c = indicators.find((x) => x.id === d.id);
      const out = outputs.get(d.id);
      if (!c || !out) continue;
      const single = DEF[c.kind].placement === "overlay" && out.lines.length === 1;
      const colourOf = (token: TokenKey) => palette[single ? overlayColour(overlayIndex) : token];
      out.lines.forEach((line, i) => {
        const s = d.series[i] as ISeriesApi<"Line">;
        s.applyOptions({ color: colourOf(line.color), lineStyle: line.dashed ? LineStyle.Dashed : LineStyle.Solid,
          title: d.pane > 0 ? line.name : "", priceFormat: { type: "price", precision: out.precision, minMove: 10 ** -out.precision },
          autoscaleInfoProvider: out.range ? () => ({ priceRange: { minValue: out.range![0], maxValue: out.range![1] } }) : undefined });
        s.setData(bars.map((b, k) => (line.values[k] == null ? { time: b.time as UTCTimestamp } : { time: b.time as UTCTimestamp, value: line.values[k]! })));
      });
      if (out.histogram) {
        const s = d.series[out.lines.length] as ISeriesApi<"Histogram">;
        const hist = out.histogram;
        s.setData(bars.map((b, k) => {
          const v = hist.values[k];
          if (v == null) return { time: b.time as UTCTimestamp };
          const colour = c.kind === "volume" && b.provisional ? provisionalColor() : rgba(hist.up[k] ? palette.up : palette.down, 0.45);
          return { time: b.time as UTCTimestamp, value: v, color: colour };
        }));
      }
      const host = d.series[0];
      if (host) {
        for (const l of d.levels) host.removePriceLine(l);
        d.levels = (out.levels ?? []).map((price) => host.createPriceLine({ price, color: palette.faint, lineWidth: 1,
          lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: "" }));
      }
      if (DEF[c.kind].placement === "overlay") overlayIndex++;
    }
  }, [outputs, payload, indicators, themeVersion, structure]);

  // The forming bar (D-099): only the newest points are updated, so panning and hovering are not disturbed.
  // Candles at most 10 times a second; indicators, which need the whole history, once a second.
  const [liveBar, setLiveBar] = useState<Bar | null>(null);
  /** The payload `liveBar` continues; a new selection must never show the previous market's live bar (F-018). */
  const livePayload = useRef<BarsResponse | null>(null);
  const [liveOutputs, setLiveOutputs] = useState<Map<string, IndicatorOutput> | null>(null);
  useEffect(() => {
    livePayload.current = payload;
    setLiveBar(null);
    setLiveOutputs(null);
    const base = payload?.bars;
    if (!live || !payload || !base?.length) return;
    const last = base[base.length - 1]!;
    let timer: number | null = null;
    let lastIndicators = 0, candlesTo = last.time, indicatorsTo = last.time;
    const run = () => {
      timer = null;
      const h = handles.current;
      if (!h || !live.seeded) return;
      const bars: Bar[] = continuing(live.bars, last.time, live.step).map((b) => ({
        time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume, session: last.session, provisional: false,
        ...(last.trade_date ? { trade_date: new Date(b.time * 1000).toISOString().slice(0, 10) } : {}) }));
      const newest = bars[bars.length - 1];
      if (!newest) return;
      const kept = bars[0]!.time === last.time ? base.length - 1 : base.length;
      bars.forEach((b, i) => {
        barsByTime.current.set(b.time, b);
        indexByTime.current.set(b.time, kept + i);
        // The bar that just finished is drawn once more with its final values.
        if (b.time >= candlesTo) safeUpdate(h.candles, displayOne(b, live.step));
      });
      candlesTo = newest.time;
      setLiveBar(newest);
      const now = Date.now();
      if (now - lastIndicators < 1000) return;
      lastIndicators = now;
      const all = [...base.slice(0, kept), ...bars];
      const outs = new Map<string, IndicatorOutput>();
      for (const d of drawn.current) {
        const c = indicators.find((x) => x.id === d.id);
        if (!c) continue;
        const out = computeIndicator(c, all, payload.interval, symbol?.always_open ?? true, digits);
        outs.set(c.id, out);
        for (let k = kept; k < all.length; k++) {
          if (all[k]!.time < indicatorsTo) continue;
          const time = all[k]!.time as UTCTimestamp;
          out.lines.forEach((line, i) => { if (line.values[k] != null) safeUpdate(d.series[i] as ISeriesApi<"Line">, { time, value: line.values[k]! }); });
          const v = out.histogram?.values[k];
          if (v != null) safeUpdate(d.series[out.lines.length] as ISeriesApi<"Histogram">, { time, value: v, color: rgba(out.histogram!.up[k] ? palette.up : palette.down, 0.45) });
        }
      }
      indicatorsTo = newest.time;
      setLiveOutputs(outs);
    };
    const schedule = () => { if (timer === null) timer = window.setTimeout(run, 100); };
    run();
    const off = live.subscribe(schedule);
    return () => { off(); if (timer !== null) window.clearTimeout(timer); };
  }, [live, payload, indicators, structure, themeVersion, symbol?.always_open, digits]);

  // Theme changed (D-087): re-apply colours without moving the view.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    h.chart.applyOptions({ ...chartLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border } });
    h.candles.applyOptions(candleStyle(chartStyle));
    h.chart.applyOptions({
      crosshair: { mode: chartStyle.magnet ? CrosshairMode.Magnet : CrosshairMode.Normal },
      grid: { vertLines: { visible: chartStyle.grid }, horzLines: { visible: chartStyle.grid } },
    });
    h.chart.priceScale("right").applyOptions({ mode: SCALE_MODE[chartStyle.scale] });
    const bars = payload?.bars ?? [];
    if (bars.length) {
      const view = h.chart.timeScale().getVisibleLogicalRange();
      h.candles.setData(display(bars));
      if (view) h.chart.timeScale().setVisibleLogicalRange(view);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeVersion, chartStyle.candle, chartStyle.scale, chartStyle.magnet, chartStyle.grid]);

  // "Fit": every loaded bar in view, and the price scale back to automatic.
  useEffect(() => {
    const h = handles.current;
    if (!h || !fitKey) return;
    h.chart.timeScale().fitContent();
    h.chart.panes().forEach((_, i) => h.chart.priceScale("right", i).applyOptions({ autoScale: true }));
  }, [fitKey]);

  // Heatmap cells follow the bars they belong to; the current-book profile follows each snapshot.
  useEffect(() => {
    handles.current?.heat.setData(heatmap?.cells ?? [], (payload?.bars ?? []).map((b) => b.time));
  }, [heatmap?.cells, payload]);
  useEffect(() => {
    handles.current?.heat.setSample(heatmap?.sample ?? null);
  }, [heatmap?.sample]);
  useEffect(() => {
    handles.current?.heat.refresh();
  }, [themeVersion]);

  // Drawings and alarms of this market, redrawn when they change anywhere on the page (D-108).
  const [drawVersion, setDrawVersion] = useState(0);
  useEffect(() => {
    const bump = () => setDrawVersion((n) => n + 1);
    const a = subscribeDrawings(bump), b = subscribeAlarms(bump);
    return () => { a(); b(); };
  }, []);
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const times = (payload?.bars ?? []).map((b) => b.time);
    timesRef.current = times;
    const sym = symbol?.symbol;
    const items: Drawing[] = sym ? drawingsFor(sym) : [];
    h.draw.set(times, items, sym ? waitingAlarms(sym).map((a) => ({ id: a.id, price: a.price })) : []);
  }, [payload, symbol?.symbol, drawVersion, themeVersion]);
  // Changing the tool or the market drops a half-placed drawing.
  useEffect(() => { anchor.current = null; handles.current?.draw.setPreview(null); }, [tool, symbol?.symbol]);

  // Roll markers plus any Academy annotations; re-applied on new data and theme changes.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const times = (payload?.bars ?? []).map((b) => b.time);
    const extra = h.layer.apply(annotations, times);
    const rolls = payload ? rollMarkers(times, payload.rolls, payload.observed_rolls) : [];
    h.markers.setMarkers([...rolls, ...extra].sort((a, b) => (a.time as number) - (b.time as number)));
    if (!annotations) h.layer.resetFocus();
    h.layer.focus(annotations, times, annotationKey);
  }, [payload, annotations, annotationKey, themeVersion]);

  // Gamma levels are ESTIMATES: dashed lines, every title says so.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    for (const line of lines.current) h.candles.removePriceLine(line);
    lines.current = (levels ?? []).map((l) =>
      h.candles.createPriceLine({ price: l.price, color: l.color, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: l.title }),
    );
  }, [levels]);

  // Read the newest bar from the payload being rendered, never from a ref that an
  // effect updates later: otherwise the previous symbol's bar shows under the new
  // symbol's name until something else causes a re-render (F-018).
  const loadedNewest = payload?.bars[payload.bars.length - 1] ?? null;
  const newest = live && liveBar && loadedNewest && payload === livePayload.current ? liveBar : loadedNewest;
  // A hovered live bar is replaced with every update: show its newest version.
  const current = hovered ? barsByTime.current.get(hovered.time) : undefined;
  const bar = hovered && current && (current === hovered || (live && liveBar && payload === livePayload.current)) ? current : newest;
  const direction = bar && bar.close >= bar.open ? "up" : "down";
  const barIndex = bar ? indexByTime.current.get(bar.time) ?? (payload ? payload.bars.length - 1 : -1) : -1;
  const valueText = (c: IndicatorConfig) => {
    const out = (live && payload === livePayload.current && liveOutputs?.get(c.id)) || outputs.get(c.id);
    if (!out || barIndex < 0) return "";
    const parts = out.lines.map((l) => l.values[barIndex]).concat(out.histogram && c.kind !== "volume" ? [out.histogram.values[barIndex]] : []);
    if (c.kind === "volume") return (out.histogram?.values[barIndex] ?? 0).toLocaleString("en-US");
    return parts.map((v) => (v == null ? "–" : v.toFixed(out.precision))).join(" / ");
  };

  return (
    <div className="chart-wrap">
      <div id={pid("readout")} className="readout" aria-live="off">
        {bar && payload && (
          <>
            <b>
              {payload.symbol} {payload.interval}
            </b>
            <b>{bar.trade_date ? `Trade date ${bar.trade_date}` : formatFull(bar.time, zone)}</b>
            <b className={direction}>O {bar.open.toFixed(digits)}</b>
            <b className={direction}>H {bar.high.toFixed(digits)}</b>
            <b className={direction}>L {bar.low.toFixed(digits)}</b>
            <b className={direction}>C {bar.close.toFixed(digits)}</b>
            <b className={direction}>V {bar.volume.toLocaleString("en-US")}</b>
            <b>{SESSION_NAMES[bar.session] ?? ""}</b>
            {live && bar === liveBar && <b className="live-tag">LIVE: still forming</b>}
            {bar.provisional && <b>PROVISIONAL: still forming, built from completed 5m bars</b>}
            {overlays.map((c) => <b key={c.id} className="ind-value">{indicatorTitle(c)} {valueText(c)}</b>)}
            {hoverCell && hovered?.time === bar.time && (
              <b id={pid("heat-readout")} className={hoverCell.side === "bid" ? "up" : "down"}>
                Heatmap: {formatGex(hoverCell.usd)} resting {hoverCell.side === "bid" ? "bids" : "asks"}{" "}
                {hoverCell.p0.toFixed(digits)}–{hoverCell.p1.toFixed(digits)} (average)
              </b>
            )}
          </>
        )}
      </div>
      <div id={pid("chart")} className={`chart${tool === "erase" ? " erasing" : tool !== "none" ? " drawing" : ""}`} ref={container} />
      {panes.map((c, i) => paneTops[i + 1] !== undefined && (
        <div key={c.id} className="pane-label" data-indicator={c.id} style={{ top: paneTops[i + 1]! + 2 }}>
          {indicatorTitle(c)} <span>{valueText(c)}</span>
        </div>
      ))}
    </div>
  );
}
