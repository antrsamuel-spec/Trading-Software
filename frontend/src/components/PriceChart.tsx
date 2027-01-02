import { liqMarks, type Recorded } from "../chart/liquidations";
import { market } from "../providers";
import { fetchRecordedLiq, mergeLiq } from "../chart/recordedLiq";
import { recorderUrl } from "../live/recorderHistory";
import { loadRecorder } from "../live/recorderSettings";
import { takerRows, type TakerData } from "../chart/takerDelta";
import { NATIVE } from "../chart/intervals";
import { KLINES_URL } from "../live/candleFeed";
import { meteredFetch } from "../live/budget";
import { BubbleLog, bubbleMarks } from "../chart/bubbles";
import { liveFeed } from "../live/feed";
import { ASK_AT, shifted } from "../chart/older";
import { nextStart, secondsOf } from "../chart/intervals";
import { derivFeed } from "../live/derivFeed";
import type { LiqData } from "../chart/liquidations";
import { type AutoscaleInfo,
  CandlestickSeries,
  createSeriesMarkers,
  createTextWatermark,
  type ITextWatermarkPluginApi,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  PriceScaleMode,
  type CandlestickData,
  type IChartApi,
  type IPaneApi,
  type ISeriesApi,
  type IPriceLine,
  type ISeriesMarkersPluginApi,
  type Logical,
  type SeriesType,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import type { SeriesMarker } from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Annotations } from "../academy/demos";
import type { Bar, BarsResponse, BookSample, FootprintBar, FootprintResponse, SymbolInfo } from "../api";
import { AnnotationLayer } from "../chart/annotate";
import { FootprintLayer, type Numbers, OPEN_BAR_PX } from "../chart/footprintLayer";
import { HeatmapLayer, type HeatCell } from "../chart/heatmapLayer";
import { cleanParams, computeIndicator, DEF, DEFAULT_INDICATORS, indicatorTitle, overlayColour, type IndicatorConfig,
  type IndicatorOutput } from "../chart/indicators";
import { brokenAfter, type Node, VolumeNodeLayer } from "../chart/volumeNodes";
import { type Summary, VolumeProfileLayer } from "../chart/volumeProfile";
import { breaksAfter, HatchLayer, missingTimes } from "../chart/flow";
import { AbsorptionCard } from "./AbsorptionCard";
import { rollMarkers } from "../chart/markers";
import { DayLayer, dayRanges, quartersOf } from "../chart/dayLayer";
import { SessionShade } from "../chart/sessionShade";
import { continuing, type CandleFeed } from "../live/candleFeed";
import { compact } from "../footprintGrid";
import { formatClock, formatFull, formatTick, grouped, pricePrecision, type Zone } from "../format";
import { homeOf, sessionAt } from "../homeHours";
import { usePid } from "../ids";
import { addDrawing, DrawingLayer, drawingsFor, logicalToTime, timeToLogical, MAX_STROKE, newId, removeDrawing, replaceDrawing, selectDrawing, selectedDrawing,
  subscribeDrawings, type Drawing, type Point } from "../chart/drawings";
import { pointsOf, tidyPosition, withPoints, type Xy } from "../chart/drawShapes";
import { TOOL, type DrawKind, type Tool } from "../chart/drawTools";
import { calm, CandleGlide, handsOn, PointGlide, ScaleGlide, slideIn } from "../chart/glide";
import { addAlarm, removeAlarm, subscribeAlarms, waitingAlarms } from "../live/alarms";
import { barColour, drawnStyle, levelStyle, lineCount } from "../chart/indicatorSettings";
import { type Look, lookOptions, sectionAt } from "../chart/look";
import { solidOn } from "../chart/backing";
import { GridLayer, type GridLines } from "../chart/gridLayer";
import { DEFAULT_STYLE, heikinAshi, type ChartStyle, type Ohlc } from "../chart/style";
import { dvol } from "../options/feed";
import { chartLayout, chartSky, crosshairColors, fonts, palette, rgba, useThemeVersion, type TokenKey } from "../theme";
import { showSky, Sky, type SkyId } from "../chart/sky";
import { formatGex } from "./GammaPanel";
import { safeUpdate } from "../chart/safeUpdate";
import { zoneChart } from "../chart/zoneTime";

const provisionalColor = () => rgba(palette.neutral, 0.45);
const INITIAL_VISIBLE_BARS = 300;
/** Default share of the height: the price pane 4, each indicator pane 1 (D-097). */
export const PRICE_PANE_STRETCH = 4;

/** The trades drawn into the candles of a footprint chart (D-131). */
export interface FootprintView {
  bars: readonly FootprintBar[];
  /** The engine's last answer: when it changes, older bars may have changed too. */
  base: FootprintResponse | null;
  rowSize: number;
  /** Called with the first bar on screen while cells are shown. */
  need: (from: number) => void;
  /** What the footprint's boxes say (D-171). */
  look?: Look;
}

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
  /** Set for a footprint chart: candles open into rows of bought and sold volume when zoomed in (D-131). */
  footprint?: FootprintView | null;
  /** Overlays and indicator panes (D-097). Volume is one of them. */
  indicators?: IndicatorConfig[];
  /** Stored pane heights as stretch factors: "price" and each pane indicator's id. */
  paneSizes?: Record<string, number>;
  /** Called after the user drags a pane divider. */
  onPaneSizes?: (sizes: Record<string, number>) => void;
  /** Candle style, price scale, crosshair and grid (D-107) */
  chartStyle?: ChartStyle;
  /** Another market drawn over this one; both are then read as percent from the first candle on screen (brief item 40). */
  compare?: { symbol: string; bars: Bar[]; live: CandleFeed | null } | null;
  /** Changes once per press of "Fit": show all loaded bars, price scale back to automatic. */
  fitKey?: number;
  /** The chart was scrolled close to its first candle. */
  onOlder?: (() => void) | undefined;
  /** A right click on the chart: open the box of what is under the pointer (D-168). */
  onLook?: (section: string | null, x: number, y: number) => void;
  /** A right click in an indicator's own pane opens its boxes (D-170). */
  onIndicator?: (id: string, x: number, y: number) => void;
  /** Drawing tool in use (D-108); drawings and alarms belong to the market `symbol`. */
  tool?: Tool;
  /** Called after a drawing is placed, so the toolbar can go back to the cursor. */
  onToolDone?: () => void;
}

interface Handles {
  chart: IChartApi;
  /** Days begin at midnight of another zone. */
  turn: (zone: Zone) => void;
  candles: ISeriesApi<"Candlestick">;
  shade: SessionShade;
  markers: ISeriesMarkersPluginApi<Time>;
  layer: AnnotationLayer;
  heat: HeatmapLayer;
  foot: FootprintLayer;
  nodes: VolumeNodeLayer;
  vp: VolumeProfileLayer;
  /** The chart's own grid lines, on every pane; without an argument, new panes get the last ones. */
  grid: (lines?: GridLines) => void;
  hatch: HatchLayer;
  days: DayLayer;
  draw: DrawingLayer;
  /** The name in the background (D-168) */
  mark: ITextWatermarkPluginApi<Time>;
}

/** The chart series of one indicator, in the order of its output (lines, then the histogram). */
interface Drawn { id: string; pane: number; series: ISeriesApi<SeriesType>[]; levels: IPriceLine[] }

function candleStyle(style: ChartStyle) {
  const own = lookOptions(style.look ?? {}, palette).candles;
  // Hollow candles: rising bodies are only their outline, whatever else was chosen.
  return style.candle === "hollow" ? { ...own, upColor: rgba(palette.up, 0), borderVisible: true } : own;
}

function watermarkOptions(style: ChartStyle) {
  const w = lookOptions(style.look ?? {}, palette).watermark;
  return { visible: w.visible, horzAlign: w.horzAlign, vertAlign: w.vertAlign, lines: [{ text: w.text, color: w.color, fontSize: w.size, fontFamily: fonts.ui, fontStyle: "bold" }] };
}

/** Theme colours first, then what was chosen for this chart (D-168). A moving background stays visible. */
function applyLook(h: Handles, style: ChartStyle) {
  h.heat.setLook(style.look ?? {});
  const own = lookOptions(style.look ?? {}, palette), { layout, grid, ...rest } = own.chart;
  h.grid({ vert: { ...own.grid.vert, on: style.grid && own.grid.vert.on }, horz: { ...own.grid.horz, on: style.grid && own.grid.horz.on } });
  const { background, ...text } = layout;
  h.chart.applyOptions({ ...rest, layout: { ...text, ...(chartSky() === "none" ? { background } : {}) },
    grid: { vertLines: { ...grid.vertLines, visible: style.grid && grid.vertLines.visible }, horzLines: { ...grid.horzLines, visible: style.grid && grid.horzLines.visible } } });
  h.chart.priceScale("right").applyOptions(own.priceScale);
  h.candles.applyOptions(candleStyle(style));
  h.mark.applyOptions(watermarkOptions(style));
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

/** A candle that the footprint's cells stand in for (D-193): not drawn, while the price scale keeps its colour. */
function unseen(point: CandlestickData<UTCTimestamp>): CandlestickData<UTCTimestamp> {
  const clear = rgba(point.close >= point.open ? palette.up : palette.down, 0);
  return { ...point, color: clear, wickColor: clear, borderColor: clear };
}

/** The width of a candle that leaves room for a footprint's profile and its numbers. */
const PROFILE_BAR_PX = 124;

const SESSION_NAMES: Record<string, string> = { rth: "RTH", eth: "Overnight", closed: "Closed", continuous: "24/7", day: "Trading day" };

/** Pane indicators in drawing order: pane 1, 2, ... below the price pane. */
export function paneIndicators(indicators: readonly IndicatorConfig[]): IndicatorConfig[] {
  return indicators.filter((c) => DEF[c.kind]?.placement === "pane");
}

/** Delta and cumulative delta: values from the footprint's trades (D-131). */
const NO_NODES: readonly Node[] = [];
const isTradePane = (c: IndicatorConfig) => c.kind === "delta" || c.kind === "cumdelta";

/** Pane heights -> stretch factors keyed by "price" and indicator id (rounded; they only matter relative to each other). */
export function sizesFromHeights(heights: readonly number[], ids: readonly string[]): Record<string, number> {
  const total = heights.reduce((a, b) => a + b, 0) || 1;
  const out: Record<string, number> = {};
  ids.forEach((id, i) => { out[id] = Math.max(0.05, Math.round(((heights[i] ?? 0) / total) * 1000) / 100); });
  return out;
}

/** The chart's own colours; see-through when a moving background is chosen (D-140). */
function priceLayout() {
  const base = chartLayout();
  return chartSky() === "none" ? base : { ...base, layout: { ...base.layout, background: { color: "transparent" } } };
}
const seedOf = (id: string) => [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7);

/** The moving background behind one chart. */
function SkyCanvas({ kind, seed }: { kind: SkyId; seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const themeVersion = useThemeVersion();
  useEffect(() => (ref.current ? showSky(new Sky(ref.current, kind, seed)) : undefined), [kind, seed, themeVersion]);
  return <canvas ref={ref} className="chart-sky" aria-hidden="true" />;
}

export function PriceChart({ payload, symbol, zone, keepView, levels, annotations = null, annotationKey = null, heatmap = null,
  live = null, footprint = null, indicators = DEFAULT_INDICATORS, paneSizes, onPaneSizes, chartStyle = DEFAULT_STYLE, fitKey = 0, onOlder,
  tool = "none", onToolDone, onLook, onIndicator, compare = null }: Props) {
  const toolRef = useRef<Tool>(tool);
  toolRef.current = tool;
  const tickRef = useRef(symbol?.tick_size ?? 0);
  tickRef.current = symbol?.tick_size ?? 0;
  const symbolRef = useRef(symbol?.symbol);
  symbolRef.current = symbol?.symbol;
  const doneRef = useRef(onToolDone);
  doneRef.current = onToolDone;
  /** Points clicked so far of a drawing that takes two or three clicks. */
  const anchors = useRef<Point[]>([]);
  /** True while a drawing is dragged or a brush stroke is drawn. */
  const busy = useRef(false);
  const timesRef = useRef<number[]>([]);
  const pid = usePid();
  const lines = useRef<IPriceLine[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const handles = useRef<Handles | null>(null);
  /** Price range of one footprint row as drawn: zoomed out, rows are combined (D-139). */
  const [shownRows, setShownRows] = useState<{ size: number; numbers: Numbers }>({ size: 0, numbers: "none" });
  const drawn = useRef<Drawn[]>([]);
  const zoneRef = useRef(zone);
  const barsByTime = useRef(new Map<number, Bar>());
  const styleRef = useRef(chartStyle);
  styleRef.current = chartStyle;
  /** Heikin-Ashi candles drawn so far, by time: the next one starts from the previous one. */
  const haByTime = useRef(new Map<number, Ohlc>());
  /** Bars as drawn: real candles, or Heikin-Ashi ones built from them. */
  /** Candles the footprint draws as cells: kept out of the candle series. */
  const covered = useRef<ReadonlySet<number>>(new Set());
  const veiled = (p: CandlestickData<UTCTimestamp>) => (covered.current.has(p.time) ? unseen(p) : p);
  const display = (bars: readonly Bar[]): CandlestickData<UTCTimestamp>[] => {
    if (styleRef.current.candle !== "heikin") return bars.map((b) => veiled(candle(b)));
    const ha = heikinAshi(bars);
    haByTime.current = new Map(ha.map((x) => [x.time, x]));
    return ha.map((x, i) => veiled({ ...candle(bars[i]!), open: x.open, high: x.high, low: x.low, close: x.close }));
  };
  const displayOne = (bar: Bar, step: number): CandlestickData<UTCTimestamp> => {
    if (styleRef.current.candle !== "heikin") return veiled(candle(bar));
    const x = heikinAshi([bar], haByTime.current.get(bar.time - step) ?? null)[0]!;
    haByTime.current.set(bar.time, x);
    return veiled({ ...candle(bar), open: x.open, high: x.high, low: x.low, close: x.close });
  };
  /** While the newest candle is hidden under cells, its price line keeps the colour the candle would have. */
  const priceLine = (h: NonNullable<typeof handles.current>) => {
    const all = h.candles.data() as readonly CandlestickData<UTCTimestamp>[], last = all[all.length - 1];
    const want = last && covered.current.has(last.time) ? (last.close >= last.open ? palette.up : palette.down)
      : lookOptions(styleRef.current.look ?? {}, palette).candles.priceLineColor ?? "";
    if (h.candles.options().priceLineColor !== want) h.candles.applyOptions({ priceLineColor: want });
  };
  /** Hides the candles that are drawn as cells now, and brings back the others (after new trades and after zooming). */
  const unveil = () => {
    const h = handles.current;
    if (!h) return;
    const next = h.foot.covers(), now = covered.current;
    if (next.size !== now.size || [...next].some((t) => !now.has(t))) {
      covered.current = next;
      const items = h.candles.data() as readonly CandlestickData<UTCTimestamp>[];
      if (items.length) {
        const view = h.chart.timeScale().getVisibleLogicalRange();
        h.candles.setData(items.map((p) => veiled(candle({ time: p.time, open: p.open, high: p.high, low: p.low, close: p.close,
          provisional: barsByTime.current.get(p.time)?.provisional ?? false } as unknown as Bar))));
        if (view) h.chart.timeScale().setVisibleLogicalRange(view);
      }
    }
    priceLine(h);
  };
  const indexByTime = useRef(new Map<number, number>());
  const cells = !!footprint;
  const footRef = useRef(footprint);
  footRef.current = footprint;
  const footByTime = useMemo(() => new Map((footprint?.bars ?? []).map((b) => [b.time, b])), [footprint?.bars]);
  /** The footprint's trades for the indicators that use them (D-142); `footRef` gives the live loop the newest ones. */
  const trades = useMemo(() => (footprint ? { byTime: footByTime, bars: footprint.bars, rowSize: footprint.rowSize } : null), [footByTime, footprint?.bars, footprint?.rowSize]);
  const tradesRef = useRef(trades);
  tradesRef.current = trades;
  /** A volume profile is on: the readout names the row under the mouse. */
  const profileRef = useRef(false);
  const [vpSummary, setVpSummary] = useState<Summary | null>(null);
  const [scaleWidth, setScaleWidth] = useState(0);
  const [hoverPrice, setHoverPrice] = useState<number | null>(null);
  const [hovered, setHovered] = useState<Bar | null>(null);
  const [hoverCell, setHoverCell] = useState<HeatCell | null>(null);
  const [paneTops, setPaneTops] = useState<number[]>([]);
  const themeVersion = useThemeVersion();
  // Read on every render: a change of background is a theme change, which renders the chart again.
  const sky = chartSky();
  const sizesRef = useRef(paneSizes);
  const onSizesRef = useRef(onPaneSizes);
  sizesRef.current = paneSizes;
  onSizesRef.current = onPaneSizes;

  zoneRef.current = zone;
  const digits = symbol ? pricePrecision(symbol.tick_size) : 2;
  const panes = useMemo(() => paneIndicators(indicators), [indicators]);
  const overlays = useMemo(() => indicators.filter((c) => DEF[c.kind]?.placement === "overlay"), [indicators]);
  // Which series exist depends on the list of indicators and how many lines each draws, not on the data.
  const structure = indicators.map((c) => `${c.id}:${c.kind}:${lineCount(c)}`).join(",");

  // Forced orders are heard only while a chart shows them.
  const liqMarket = indicators.some((c) => c.kind === "liq") ? symbol?.binance_symbol ?? null : null;
  // Large trades as circles (item 25), from the live trades while the indicator is on the chart.
  const bubblesOf = indicators.find((c) => c.kind === "bubbles"), bubbleMarket = bubblesOf ? symbol?.binance_symbol ?? null : null;
  const bubbleMin = bubblesOf ? cleanParams("bubbles", bubblesOf.params).min! : 0;
  const bubbleRef = useRef<{ since: number | null; shown: number }>({ since: null, shown: 0 });
  useEffect(() => {
    const h = handles.current;
    if (!h || !bubbleMarket) return;
    const feed = liveFeed(bubbleMarket, symbol?.tick_size ?? 0.01), log = new BubbleLog(), layer = createSeriesMarkers(h.candles, []);
    const off = feed.subscribe(() => log.add(feed.trades, feed.tradeCount));
    const draw = () => {
      const list = log.list(bubbleMin);
      bubbleRef.current = { since: feed.trades.length ? bubbleRef.current.since ?? Date.now() : null, shown: list.length };
      layer.setMarkers(bubbleMarks(list, payload?.interval ?? "5m", bubbleMin, rgba(palette.up, 0.55), rgba(palette.down, 0.55)) as SeriesMarker<Time>[]);
    };
    const timer = window.setInterval(draw, 1000);
    return () => { window.clearInterval(timer); off(); layer.detach(); bubbleRef.current = { since: null, shown: 0 }; };
  }, [bubbleMarket, bubbleMin, payload?.interval, symbol?.tick_size, themeVersion]);
  // Delta from the exchange's candles (item 25), asked for again every half minute.
  const takerWanted = indicators.some((c) => c.kind === "spotdelta" || c.kind === "divergence" || (c.kind === "vp" && (c.params.split ?? 0) > 0));
  const takerMarket = takerWanted ? symbol?.binance_symbol ?? null : null, takerStep = payload && NATIVE.includes(payload.interval) ? payload.interval : null;
  const takerRef = useRef<TakerData | null>(null);
  const [takerTick, setTakerTick] = useState(0);
  useEffect(() => {
    takerRef.current = null;
    setTakerTick((n) => n + 1);
    if (!takerMarket || !takerStep) return;
    let gone = false;
    const ask = async () => {
      const rows = async (url: string) => { const r = await meteredFetch(url); if (!r.ok) throw new Error(String(r.status)); return takerRows((await r.json()) as unknown[][]); };
      const [perp, spot] = await Promise.allSettled([rows(KLINES_URL(takerMarket, takerStep, 1000)),
        rows(market().rest.spotCandles(takerMarket, takerStep, 1000))]);
      if (gone || perp.status !== "fulfilled") return;
      takerRef.current = { perp: perp.value, spot: spot.status === "fulfilled" ? spot.value : null };
      setTakerTick((n) => n + 1);
    };
    void ask();
    const timer = window.setInterval(() => void ask(), 30_000);
    return () => { gone = true; window.clearInterval(timer); };
  }, [takerMarket, takerStep]);
  const liqFrom = liqMarket ? payload?.bars[0]?.time ?? 0 : 0;
  const liqRef = useRef<LiqData | null>(null);
  const [liqTick, setLiqTick] = useState(0);
  useEffect(() => {
    liqRef.current = null;
    if (!liqMarket) return;
    const feed = derivFeed(liqMarket), off = feed.subscribe(false);
    // What the owner's recorder kept comes first, so the pane does not start empty (brief item 9).
    let recorded: Recorded | null = null, gone = false;
    const take = () => { liqRef.current = mergeLiq(recorded, { list: feed.liquidations, since: feed.since }); setLiqTick((n) => n + 1); };
    const { url, token } = loadRecorder(), base = recorderUrl(url), now = Date.now();
    if (base && token && liqFrom) fetchRecordedLiq(base, token, liqMarket, Math.max(liqFrom * 1000, now - 14 * 86_400_000), now)
      .then((got) => { if (!gone) { recorded = got; take(); } }).catch(() => { /* no recorder running: the live stream alone */ });
    const timer = window.setInterval(take, 2000);
    return () => { gone = true; window.clearInterval(timer); off(); };
  }, [liqMarket, liqFrom]);

  const outputs = useMemo(() => {
    const bars = payload?.bars ?? [];
    const out = new Map<string, IndicatorOutput>();
    for (const c of indicators) out.set(c.id, computeIndicator(c, bars, payload?.interval ?? "5m", symbol?.always_open ?? true, digits, tradesRef.current, liqRef.current, takerRef.current));
    return out;
  }, [payload, indicators, symbol?.always_open, digits, footprint?.base, liqTick, takerTick]);

  // Delta divergence: an arrow beside each candle it was found on.
  useEffect(() => {
    const h = handles.current, found = indicators.filter((c) => c.kind === "divergence").flatMap((c) => outputs.get(c.id)?.divergences ?? []);
    if (!h || !found.length) return;
    const bars = payload?.bars ?? [];
    const layer = createSeriesMarkers(h.candles, found.map((d) => (d.side === "sell"
      ? { time: bars[d.index]!.time as Time, position: "aboveBar" as const, shape: "arrowDown" as const, color: palette.down }
      : { time: bars[d.index]!.time as Time, position: "belowBar" as const, shape: "arrowUp" as const, color: palette.up })).sort((a, b) => Number(a.time) - Number(b.time)));
    return () => { try { layer.detach(); } catch { /* the chart is gone already */ } };
  }, [outputs, themeVersion]);

  // Liquidations on the price chart: a square under the candle for closed longs, above it for closed shorts.
  useEffect(() => {
    const h = handles.current, bars = payload?.bars ?? [];
    const found = indicators.filter((c) => c.kind === "liq").flatMap((c) => { const b = outputs.get(c.id)?.liquidations; return b ? liqMarks(bars, b, cleanParams("liq", c.params).mark!) : []; });
    if (!h || !found.length) return;
    const layer = createSeriesMarkers(h.candles, found.map((m) => ({ time: m.time as Time, position: m.side === "long" ? "belowBar" as const : "aboveBar" as const,
      shape: "square" as const, color: m.side === "long" ? palette.down : palette.up, text: compact(m.usd) })));
    return () => { try { layer.detach(); } catch { /* the chart is gone already */ } };
  }, [outputs, themeVersion]);

  const lookAt = (e: React.MouseEvent) => {
    const h = handles.current, el = container.current;
    if (!h || !el || !onLook) return;
    e.preventDefault();
    const box = el.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    const pane = panes.filter((_, i) => paneTops[i + 1] !== undefined && y >= paneTops[i + 1]!).pop();
    if (pane && onIndicator && y < el.clientHeight - h.chart.timeScale().height()) { onIndicator(pane.id, e.clientX, e.clientY); return; }
    const index = h.chart.timeScale().coordinateToLogical(x), bar = index === null ? undefined : payload?.bars[Math.round(index)];
    const top = bar ? h.candles.priceToCoordinate(bar.high) : null, bottom = bar ? h.candles.priceToCoordinate(bar.low) : null;
    onLook(sectionAt({ x, y, width: el.clientWidth, height: el.clientHeight, priceScale: h.chart.priceScale("right").width(), timeScale: h.chart.timeScale().height(),
      onCandle: top !== null && bottom !== null && y >= Math.min(top, bottom) - 4 && y <= Math.max(top, bottom) + 4 }), e.clientX, e.clientY);
  };

  /** The library gives new panes their height a frame or two later, so the labels are placed twice. */
  const measureSoon = () => { window.setTimeout(measure, 0); window.setTimeout(measure, 150); };

  /** Where each pane starts (pixels from the top), for the pane labels. */
  const measure = () => {
    const h = handles.current;
    if (!h) return;
    const heights = h.chart.panes().map((p) => p.getHeight());
    const tops: number[] = [];
    let y = 0;
    for (const height of heights) { tops.push(y); y += height + 1; }
    setPaneTops((old) => (old.length === tops.length && old.every((v, i) => v === tops[i]) ? old : tops));
  };

  useEffect(() => {
    if (!container.current) return;
    const el = container.current;
    const { chart, turn } = zoneChart(el, zoneRef.current, {
      autoSize: true,
      ...priceLayout(),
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
    const foot = new FootprintLayer((time) => indexByTime.current.get(time), (size, numbers) => setShownRows({ size, numbers }));
    candles.attachPrimitive(foot);
    const nodes = new VolumeNodeLayer((time) => indexByTime.current.get(time), (time) => barsByTime.current.get(time));
    candles.attachPrimitive(nodes);
    const vp = new VolumeProfileLayer();
    candles.attachPrimitive(vp);
    const hatch = new HatchLayer();
    candles.attachPrimitive(hatch);
    vp.onSummary = setVpSummary;
    chart.timeScale().subscribeSizeChange((width) => setScaleWidth(width));
    const days = new DayLayer();
    candles.attachPrimitive(days);
    const markers = createSeriesMarkers(candles, []);
    const draw = new DrawingLayer();
    draw.candles = () => [...barsByTime.current.values()];
    candles.attachPrimitive(draw);
    /** The chart point under the mouse: on a bar, or exactly there (`free`, for brush strokes); price from the price axis. */
    const pointAt = (x: number, y: number, free = false): Point | null => {
      const ts = chart.timeScale();
      let logical: number | null = ts.coordinateToLogical(x);
      if (logical !== null && free) {
        const here = ts.logicalToCoordinate(logical as Logical), next = ts.logicalToCoordinate((logical + 1) as Logical);
        if (here !== null && next !== null && next !== here) logical += (x - here) / (next - here);
      }
      const time = logical === null ? null : logicalToTime(timesRef.current, logical);
      const price = candles.coordinateToPrice(y);
      return time === null || price === null ? null : { time, price };
    };
    /** Selects a drawing; its options open beside it, inside this chart. */
    let clicked: { id: string; x: number; y: number } | null = null;   // the click, from the chart's corner
    const select = (sym: string, d: Drawing, e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      clicked = { id: d.id, x: e.clientX - r.left, y: e.clientY - r.top };
      const right = r.left + chart.timeScale().width(), floor = r.top + (chart.panes()[0]?.getHeight() ?? r.height);
      const inX = (v: number) => Math.max(r.left, Math.min(v, right)), inY = (v: number) => Math.max(r.top, Math.min(v, floor));
      const at = pointsOf(d).map((q) => draw.xy(q)).filter((q): q is Xy => q !== null);
      // Endless lines have one point, maybe far from the click: the click counts too.
      const xs = [e.clientX, ...at.map((q) => inX(r.left + q[0]))], ys = [e.clientY, ...at.map((q) => inY(r.top + q[1]))];
      selectDrawing({ symbol: sym, id: d.id,
        around: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) },
        area: { left: r.left + 8, right: right - 8, top: r.top + 8, bottom: r.bottom - 8 } });
    };
    const place = (sym: string, d: Drawing, e: { clientX: number; clientY: number }) => {
      anchors.current = [];
      draw.setPreview(null);
      addDrawing(sym, d);
      doneRef.current?.();
      // Texts are typed, and positions adjusted, right after placing them.
      if (TOOL[d.kind].text || d.kind === "long" || d.kind === "short") select(sym, d, e);
    };
    // Clicks are read from the page, not from the chart library: it drops a second click that follows the
    // first within about half a second, which breaks two-click drawings (F-075). A drag (panning) is not a click.
    const onChartClick = (x: number, y: number, e: PointerEvent) => {
      const t = toolRef.current, sym = symbolRef.current;
      if (!sym) return;
      if (t === "none") {
        const hit = draw.hit(x, y, false);
        const d = hit && drawingsFor(sym).find((q) => q.id === hit.id);
        if (d) select(sym, d, e); else selectDrawing(null);
        return;
      }
      if (t === "erase") {
        const hit = draw.hit(x, y);
        if (hit?.type === "drawing" && !drawingsFor(sym).find((d) => d.id === hit.id)?.locked) removeDrawing(sym, hit.id);
        if (hit?.type === "alarm") removeAlarm(hit.id);
        return;
      }
      const p = pointAt(x, y);
      if (!p) return;
      if (t === "alarm") {
        const times = timesRef.current;
        const last = barsByTime.current.get(times[times.length - 1] ?? -1);
        const tick = tickRef.current;
        const price = tick > 0 ? Math.round(p.price / tick) * tick : p.price;
        if (last && price > 0) { addAlarm(sym, Number(price.toFixed(12)), last.close); doneRef.current?.(); }
        return;
      }
      if (t === "long" || t === "short") {
        // A first size that is easy to grab: the reward twice the risk. Both are then dragged or typed.
        const up = t === "long" ? -1 : 1;
        const target = pointAt(x + 150, y + up * 80), stop = pointAt(x + 150, y - up * 40);
        if (!target || !stop) return;
        const entry = p.price, risk = Math.abs(entry - stop.price);
        place(sym, { id: newId(), kind: t, a: p, b: { time: target.time, price: entry - up * 2 * risk }, more: [{ time: target.time, price: stop.price }] }, e);
        return;
      }
      const pts = [...anchors.current, p], needed = TOOL[t].clicks ?? 1;
      if (needed === 0) return;
      if (pts.length < needed) { anchors.current = pts; return; }
      place(sym, withPoints({ id: newId(), kind: t, a: p }, pts), e);
    };

    /** Mouse position inside the price pane, or null elsewhere (other panes, axes). */
    const inPane = (e: PointerEvent): Xy | null => {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      return x > chart.timeScale().width() || y > (chart.panes()[0]?.getHeight() ?? 0) ? null : [x, y];
    };
    /** While a drawing is moved or a stroke drawn, the chart itself must stay still. */
    const hold = (on: boolean) => { busy.current = on; chart.applyOptions({ handleScroll: !on, handleScale: !on }); };
    let release: (() => void) | null = null;
    /** Follows the mouse until the button is let go. `finish` gets false when the gesture was cancelled. */
    const follow = (onMove: (x: number, y: number) => void, finish: (ok: boolean, e: PointerEvent | null) => void) => {
      const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); onMove(e.clientX - r.left, e.clientY - r.top); };
      const end = (ok: boolean, e: PointerEvent | null) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", stop);
        release = null;
        hold(false);
        finish(ok, e);
      };
      const up = (e: PointerEvent) => end(true, e), stop = () => end(false, null);
      release = stop;
      hold(true);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", stop);
    };

    const startStroke = (sym: string, kind: DrawKind, x0: number, y0: number) => {
      const first = pointAt(x0, y0, true);
      if (!first) return;
      let pts = [first], lx = x0, ly = y0;
      const id = newId();
      follow((x, y) => {
        const p = Math.hypot(x - lx, y - ly) >= 3 ? pointAt(x, y, true) : null;
        if (!p) return;
        lx = x; ly = y;
        pts.push(p);
        // A very long stroke keeps every second point: the shape stays, the storage stays small.
        if (pts.length >= MAX_STROKE) pts = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
        draw.setPreview(withPoints({ id, kind, a: first }, pts));
      }, (ok) => {
        draw.setPreview(null);
        // The brush stays in the hand for the next stroke; Esc puts it away.
        if (ok && pts.length > 1) addDrawing(sym, withPoints({ id, kind, a: first }, pts));
      });
    };

    const startDrag = (sym: string, d: Drawing, grip: number, x0: number, y0: number) => {
      const from = pointsOf(d), at = from.map((p) => draw.xy(p)), log0 = chart.timeScale().coordinateToLogical(x0);
      if (at.some((p) => !p) || log0 === null) return;
      let next: Drawing | null = null;
      follow((x, y) => {
        if (!next && Math.hypot(x - x0, y - y0) <= 4) return;   // still a click
        let pts: (Point | null)[];
        if (grip >= 0) {
          pts = from.map((p, i) => (i === grip ? pointAt(x, y) : p));
        } else {
          // Every point moves by the same number of bars and the same distance on screen.
          const bars = (chart.timeScale().coordinateToLogical(x) ?? log0) - log0;
          pts = from.map((p, i) => {
            const logical = timeToLogical(timesRef.current, p.time), price = candles.coordinateToPrice(at[i]![1] + y - y0);
            const time = logical === null ? null : logicalToTime(timesRef.current, logical + bars);
            return time === null || price === null ? null : { time, price };
          });
        }
        if (pts.some((p) => !p)) return;
        next = tidyPosition(withPoints(d, pts as Point[]), grip);
        draw.setPreview(next);
      }, (ok, e) => {
        if (!ok || !next || !e) { draw.setPreview(null); return; }
        replaceDrawing(sym, next);
        select(sym, next, e);
      });
    };

    let press: { x: number; y: number } | null = null;
    const onPress = (e: PointerEvent) => {
      press = e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
      const at = press && inPane(e), sym = symbolRef.current, t = toolRef.current;
      if (!at || !sym || release) return;
      if (t === "brush" || t === "highlighter") { startStroke(sym, t, at[0], at[1]); return; }
      if (t !== "none") return;
      const hit = draw.hit(at[0], at[1], false);
      if (!hit || hit.type === "alarm") return;
      const d = drawingsFor(sym).find((x) => x.id === hit.id);
      // Inside the see-through fill of a drawing that is not selected, dragging still moves the chart.
      if (!d || d.locked || (hit.type === "drawing" && hit.on === "area" && selectedDrawing()?.id !== d.id)) return;
      startDrag(sym, d, hit.type === "grip" ? hit.index : -1, at[0], at[1]);
    };
    const onRelease = (e: PointerEvent) => {
      if (!press || e.button !== 0 || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4) return;
      press = null;
      const at = inPane(e);
      if (at) onChartClick(at[0], at[1], e);
    };
    el.addEventListener("pointerdown", onPress);
    el.addEventListener("pointerup", onRelease);
    chart.subscribeCrosshairMove((param) => {
      const t = toolRef.current;
      if (anchors.current.length && param.point && t !== "none" && t !== "alarm" && t !== "erase") {
        const p = pointAt(param.point.x, param.point.y);
        if (p) draw.setPreview(withPoints({ id: "preview", kind: t, a: p }, [...anchors.current, p]));
      }
      const bar = param.time !== undefined ? barsByTime.current.get(param.time as number) : undefined;
      setHovered(bar ?? null);
      const price = param.point ? candles.coordinateToPrice(param.point.y) : null;
      setHoverCell(bar && price !== null ? heat.cellAt(bar.time, price) : null);
      setHoverPrice((footRef.current || profileRef.current) && bar ? price : null);
    });
    // Scrolling back in a footprint chart asks for the older trades, once the chart rests.
    let resting = 0;
    // Only a person's own scrolling asks for older candles, never the first placing of the picture.
    let touched = false;
    const box = container.current!;
    for (const type of ["wheel", "pointerdown"]) box.addEventListener(type, () => { touched = true; }, { passive: true });
    chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (range && touched && range.from < ASK_AT) olderRef.current?.();
      window.clearTimeout(resting);
      if (!range || !footRef.current) return;
      window.setTimeout(unveil, 0);
      resting = window.setTimeout(() => {
        const at = chart.timeScale().getVisibleLogicalRange(), times = timesRef.current;
        if (at && footRef.current && times.length && foot.opened()) footRef.current.need(times[Math.max(0, Math.min(times.length - 1, Math.ceil(at.from)))]!);
      }, 500);
    });
    const layer = new AnnotationLayer(chart, candles);
    const mark = createTextWatermark(chart.panes()[0]!, watermarkOptions(styleRef.current));
    const grids = new Map<IPaneApi<Time>, GridLayer>();
    let gridNow: GridLines | null = null;
    const grid = (lines = gridNow) => {
      gridNow = lines;
      chart.panes().forEach((pane, i) => {
        let layer = grids.get(pane);
        if (!layer) { grids.set(pane, (layer = new GridLayer(chart, i ? () => pane.getSeries()[0] : () => candles, () => timesRef.current, i === 0))); pane.attachPrimitive(layer); }
        if (lines) layer.set(lines);
      });
    };
    handles.current = { chart, turn, candles, shade, markers, layer, heat, foot, nodes, vp, grid, hatch, days, draw, mark };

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
    /** The chart moved or changed size (a header that grows, a dragged divider): the open options move with it. */
    const follows = () => {
      const now = selectedDrawing(), r = el.getBoundingClientRect();
      if (handles.current && now && clicked?.id === now.id && now.symbol === symbolRef.current && r.width > 0)
        select(now.symbol, now.drawing, { clientX: r.left + clicked.x, clientY: r.top + clicked.y });
    };
    let later = 0;
    const resize = new ResizeObserver(() => { measureSoon(); window.clearTimeout(later); later = window.setTimeout(follows, 60); });
    resize.observe(el);
    return () => {
      release?.();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerdown", onPress);
      el.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointerup", onUp);
      resize.disconnect();
      window.clearTimeout(later);
      window.clearTimeout(resting);
      handles.current = null;
      drawn.current = [];
      chart.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-render axis labels when the display zone changes.
  useEffect(() => {
    handles.current?.turn(zone);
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
          priceFormat: c.kind === "volume" || c.kind === "liq" ? { type: "volume" } : { type: "price", precision: 2, minMove: 0.01 } }, index));
      }
      drawn.current.push({ id: c.id, pane: index, series, levels: [] });
    }
    const all = h.chart.panes();
    all[0]?.setStretchFactor(paneSizes?.price ?? PRICE_PANE_STRETCH);
    drawn.current.filter((d) => d.pane > 0).forEach((d) => all[d.pane]?.setStretchFactor(paneSizes?.[d.id] ?? 1));
    h.grid();
    measureSoon();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structure]);

  // Stored sizes changed elsewhere (another session restored, layout reset): apply them.
  useEffect(() => {
    const h = handles.current;
    if (!h || !paneSizes) return;
    const all = h.chart.panes();
    all[0]?.setStretchFactor(paneSizes.price ?? PRICE_PANE_STRETCH);
    drawn.current.filter((d) => d.pane > 0).forEach((d) => all[d.pane]?.setStretchFactor(paneSizes[d.id] ?? 1));
    measureSoon();
  }, [paneSizes]);

  /** Whether the view on screen was chosen for a footprint: changing to or from it opens a fitting view. */
  const viewFor = useRef<boolean | null>(null), wasFirst = useRef<{ key: string; time: number | undefined; count?: number }>({ key: "", time: undefined });
  const olderRef = useRef(onOlder);
  olderRef.current = onOlder;
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const bars = payload?.bars ?? [];
    const key = `${payload?.symbol}|${payload?.interval}`;
    const added = wasFirst.current.key === key ? shifted(wasFirst.current.time, bars) : 0;   // older candles put in front
    // Candles added at the end while the newest was in view (a replay stepping on): the view moves with them.
    const appended = wasFirst.current.key === key && !added ? bars.length - (wasFirst.current.count ?? bars.length) : 0, had = wasFirst.current.count ?? 0;
    wasFirst.current = { key, time: bars[0]?.time, count: bars.length };
    let view = (keepView || added > 0) && viewFor.current === cells ? h.chart.timeScale().getVisibleLogicalRange() : null;
    if (view && added) view = { from: (view.from + added) as typeof view.from, to: (view.to + added) as typeof view.to };
    else if (view && appended > 0 && view.to >= had - 1) view = { from: (view.from + appended) as typeof view.from, to: (view.to + appended) as typeof view.to };
    if (bars.length) viewFor.current = cells;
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
      else if (cells) h.chart.timeScale().setVisibleLogicalRange({ from: bars.length - Math.max(3, (container.current?.clientWidth ?? 900) / OPEN_BAR_PX), to: bars.length });
      else h.chart.timeScale().setVisibleLogicalRange({ from: bars.length - INITIAL_VISIBLE_BARS, to: bars.length + 5 });
    }
    setHovered(null);
  }, [payload, symbol, keepView, cells]);

  // The footprint's cells, and the demonstration's marks above them.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    h.layer.highlight.strong = cells;
    h.foot.setLook(footprint?.look ?? {});
    h.foot.setData(footprint?.bars ?? [], footprint?.rowSize ?? 1);
    // Candles of the loaded window without trades (still loading, or never loaded) are hatched (OBRIUM item 3).
    const from = footprint?.base ? Date.parse(footprint.base.window.start) / 1000 : Infinity;
    h.hatch.set(cells && footprint ? missingTimes((payload?.bars ?? []).filter((b) => b.time >= from).map((b) => b.time), footprint.bars) : []);
    unveil();
  }, [footprint?.bars, footprint?.base, footprint?.rowSize, footprint?.look, cells, payload, themeVersion]);

  // Numbers beside the footprint's profile need room: choosing them brings the candles close enough for it.
  const profileNumbers = !!footprint && (footprint.look?.["foot.profileNumbers"] ?? "off") !== "off" && (footprint.look?.["foot.profile"] ?? "off") !== "off";
  useEffect(() => {
    const scale = handles.current?.chart.timeScale();
    if (scale && profileNumbers && scale.options().barSpacing < PROFILE_BAR_PX) scale.applyOptions({ barSpacing: PROFILE_BAR_PX });
  }, [profileNumbers]);

  // Indicator data and colours: on new data, new parameters and theme changes (colours are read now, D-087).
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const bars = payload?.bars ?? [];
    let overlayIndex = 0;
    for (const d of drawn.current) {
      const c = indicators.find((x) => x.id === d.id);
      const out = outputs.get(d.id);
      if (!c || !out || isTradePane(c)) continue;
      const back = chartSky() === "none" ? String(chartStyle.look?.["background.color"] || palette.surface) : "";
      const single = DEF[c.kind].placement === "overlay" && out.lines.length === 1;
      const colourOf = (token: TokenKey) => palette[single ? overlayColour(overlayIndex) : token];
      out.lines.forEach((line, i) => {
        const s = d.series[i] as ISeriesApi<"Line">;
        s.applyOptions({ ...drawnStyle(c, i, colourOf(line.color), !!line.dashed),
          // Key levels are told apart by their names on the price scale.
          ...(c.kind === "levels" ? { lastValueVisible: line.values[line.values.length - 1] != null } : {}),
          title: d.pane > 0 || (c.kind === "levels" && line.values[line.values.length - 1] != null) ? line.name : "", priceFormat: { type: "price", precision: out.precision, minMove: 10 ** -out.precision },
          autoscaleInfoProvider: out.range ? () => ({ priceRange: { minValue: out.range![0], maxValue: out.range![1] } }) : undefined });
        s.setData(bars.map((b, k) => (line.values[k] == null ? { time: b.time as UTCTimestamp } : { time: b.time as UTCTimestamp, value: line.values[k]! })));
      });
      if (out.histogram) {
        const s = d.series[out.lines.length] as ISeriesApi<"Histogram">;
        const hist = out.histogram;
        s.setData(bars.map((b, k) => {
          const v = hist.values[k];
          if (v == null) return { time: b.time as UTCTimestamp };
          const shade = c.kind === "volume" && b.provisional ? provisionalColor() : barColour(c, !!hist.up[k], palette);
          const colour = d.pane > 0 ? solidOn(shade, back) : shade;
          return { time: b.time as UTCTimestamp, value: v, color: colour };
        }));
      }
      const host = d.series[0];
      if (host) {
        for (const l of d.levels) host.removePriceLine(l);
        d.levels = (out.levels ?? []).map((price) => host.createPriceLine({ price, ...levelStyle(c, palette.faint), axisLabelVisible: false, title: "" }));
      }
      if (DEF[c.kind].placement === "overlay" && out.lines.length) overlayIndex++;
    }
  }, [outputs, payload, indicators, themeVersion, structure, chartStyle.look?.["background.color"]]);

  // Delta and cumulative delta come from the trades: all of them after a reload, then only the newest bars.
  const flowFrom = useRef<{ base: unknown; structure: string; payload: unknown; theme: number; breaks: string } | null>(null);
  useEffect(() => {
    const was = flowFrom.current, base = footprint?.base ?? null;
    const bars = (footprint?.bars ?? []).filter((b) => barsByTime.current.has(b.time));
    // A line stops where candles are missing or the running total starts again; a new break means drawing it anew.
    const breaks = breaksAfter(bars, payload ? secondsOf(payload.interval) ?? 60 : 60), marks = [...breaks].join();
    const all = !was || was.base !== base || was.structure !== structure || was.payload !== payload || was.theme !== themeVersion || was.breaks !== marks;
    flowFrom.current = { base, structure, payload, theme: themeVersion, breaks: marks };
    const back = chartSky() === "none" ? String(chartStyle.look?.["background.color"] || palette.surface) : "";
    const from = base?.bars[base.bars.length - 1]?.time ?? 0;
    for (const d of drawn.current) {
      const c = indicators.find((x) => x.id === d.id), s = d.series[0];
      if (!c || !s || !isTradePane(c)) continue;
      const point = (b: FootprintBar) => (c.kind === "delta"
        ? { time: b.time as UTCTimestamp, value: b.delta, color: solidOn(barColour(c, b.delta >= 0, palette), back) }
        : { time: b.time as UTCTimestamp, value: b.cumulative_delta, ...(breaks.has(b.time) ? { color: "transparent" } : {}) });
      if (all) {
        s.applyOptions(c.kind === "delta" ? { lastValueVisible: false } : { ...drawnStyle(c, 0, palette.orange, false), title: "" });
        s.setData(bars.map(point));
      } else for (const b of bars) if (b.time >= from) safeUpdate(s as ISeriesApi<"Line">, point(b));
    }
  }, [footprint?.bars, footprint?.base, indicators, structure, payload, themeVersion]);

  // The forming bar (D-099): only the newest points are updated, so panning and hovering are not disturbed.
  // Candle, volume, indicator ends and price scale flow on every screen frame (D-123, D-124); the readout, with the
  // exact values, follows ten times a second. Indicators need the whole history: new goals for them once a second.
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
    let frame: number | null = null, timer: number | null = null, dirty = true, drawnAt = 0, textAt = 0;
    const glide = new CandleGlide(), tips = new PointGlide(), scale = new ScaleGlide();
    const atOnce = () => document.hidden || calm();
    const candles = handles.current?.candles;
    candles?.applyOptions({ autoscaleInfoProvider: (original: () => AutoscaleInfo | null) => {
      const info = original(), r = info?.priceRange;
      if (!info || !r) return info;
      const { min, max } = scale.range(r.minValue, r.maxValue, performance.now(), handsOn() || atOnce());
      return { ...info, priceRange: { minValue: min, maxValue: max } };
    } });
    /** The last volume bar follows every trade, not once a second like the other indicators. */
    const volumeOf = indicators.find((x) => x.kind === "volume"), volume = drawn.current.find((d) => d.id === volumeOf?.id);
    let forming: Bar | null = null;
    let lastIndicators = 0, candlesTo = last.time, indicatorsTo = last.time;
    const run = () => {
      const h = handles.current;
      if (!h || !live.seeded) return;
      const bars: Bar[] = continuing(live.bars, last.time, (t) => nextStart(t, live.interval)).map((b) => ({
        time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume, session: last.session === "day" ? last.session : sessionAt(symbol, b.time), provisional: false,
        ...(last.trade_date ? { trade_date: new Date(b.time * 1000).toISOString().slice(0, 10) } : {}) }));
      const newest = bars[bars.length - 1];
      if (!newest) return;
      const kept = bars[0]!.time === last.time ? base.length - 1 : base.length;
      bars.forEach((b, i) => {
        barsByTime.current.set(b.time, b);
        indexByTime.current.set(b.time, kept + i);
        // The bar that just finished is drawn once more with its final values.
        if (b.time >= candlesTo && b !== newest) safeUpdate(h.candles, displayOne(b, live.step));
      });
      // Seen for the first time, or hidden: no gliding.
      glide.to(newest, !forming || atOnce());
      const added = forming !== null && newest.time > candlesTo;
      forming = newest;
      const first = { ...newest, ...glide.step(0)! };
      h.foot.setTip(first);
      if (added) slideIn(h.chart, () => safeUpdate(h.candles, displayOne(first, live.step)));
      else safeUpdate(h.candles, displayOne(first, live.step));
      priceLine(h);
      candlesTo = newest.time;
      if (volume) {
        const s = volume.series[volume.series.length - 1] as ISeriesApi<"Histogram">, time = newest.time as UTCTimestamp;
        const done = bars[bars.length - 2];
        if (added && done) safeUpdate(s, { time: done.time as UTCTimestamp, value: done.volume, color: barColour(volumeOf!, done.close >= done.open, palette) });
        const color = barColour(volumeOf!, newest.close >= newest.open, palette);
        tips.to("volume", newest.time, newest.volume, (value) => safeUpdate(s, { time, value, color }), 0, atOnce());
      }
      const now = Date.now();
      if (now - textAt >= 100) { textAt = now; setLiveBar(newest); }
      // The last value of a burst must reach the readout too.
      else timer ??= window.setTimeout(() => { timer = null; textAt = Date.now(); setLiveBar(forming); }, 100);
      if (now - lastIndicators < 1000) return;
      lastIndicators = now;
      const all = [...base.slice(0, kept), ...bars];
      const outs = new Map<string, IndicatorOutput>();
      for (const d of drawn.current) {
        const c = indicators.find((x) => x.id === d.id);
        if (!c) continue;
        const out = computeIndicator(c, all, payload.interval, symbol?.always_open ?? true, digits, tradesRef.current, liqRef.current, takerRef.current);
        outs.set(c.id, out);
        for (let k = kept; k < all.length; k++) {
          if (all[k]!.time < indicatorsTo) continue;
          const time = all[k]!.time as UTCTimestamp, tip = k === all.length - 1;
          out.lines.forEach((line, i) => {
            const value = line.values[k], put = (v: number) => safeUpdate(d.series[i] as ISeriesApi<"Line">, { time, value: v });
            if (value != null) { if (tip) tips.to(`${d.id}${i}`, time, value, put, undefined, atOnce()); else put(value); }
          });
          const v = d === volume ? null : out.histogram?.values[k], color = barColour(c, !!out.histogram?.up[k], palette);
          const put = (value: number) => safeUpdate(d.series[out.lines.length] as ISeriesApi<"Histogram">, { time, value, color });
          if (v != null) { if (tip) tips.to(`${d.id}h`, time, v, put, undefined, atOnce()); else put(v); }
        }
      }
      indicatorsTo = newest.time;
      setLiveOutputs(outs);
    };
    const draw = (now: number) => {
      frame = null;
      const dt = drawnAt ? Math.min(100, now - drawnAt) : 16;
      drawnAt = now;
      if (dirty) { dirty = false; run(); }
      const h = handles.current, shown = forming && glide.step(dt);
      if (h && shown) { h.foot.setTip({ ...forming!, ...shown }); safeUpdate(h.candles, displayOne({ ...forming!, ...shown }, live.step)); }
      tips.step(dt);
      if (dirty || !glide.settled() || !tips.settled() || scale.moving(performance.now())) frame = requestAnimationFrame(draw); else drawnAt = 0;
    };
    const schedule = () => {
      dirty = true;
      // Nothing is painted while the page is hidden; the values still have to be right when it comes back.
      if (frame === null && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const back = () => { if (!document.hidden) schedule(); };
    dirty = false;
    run();
    const off = live.subscribe(schedule);
    document.addEventListener("visibilitychange", back);
    return () => {
      off();
      handles.current?.foot.setTip(null);
      document.removeEventListener("visibilitychange", back);
      if (handles.current?.candles === candles) candles?.applyOptions({ autoscaleInfoProvider: (original: () => AutoscaleInfo | null) => original() });
      if (frame !== null) cancelAnimationFrame(frame);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [live, payload, indicators, structure, themeVersion, symbol?.always_open, digits]);

  // High volume nodes and absorption (D-142): once a second while candles are live, and when new trades were loaded.
  const nodesOf = indicators.find((c) => c.kind === "hvn"), absorptionOf = indicators.find((c) => c.kind === "absorption");
  const newestOut = (id: string) => (live && payload === livePayload.current && liveOutputs?.get(id)) || outputs.get(id);
  const nodesOut = nodesOf && newestOut(nodesOf.id), nodes = nodesOut?.nodes || NO_NODES, profile = nodesOut?.profile ?? null, profileWidth = nodesOut?.width ?? 0, wide = nodesOut?.wide ?? null;
  // The Volume profile indicator (D-161). Where both profiles would sit on the same side, the one of the nodes is left out.
  const vpOf = indicators.find((c) => c.kind === "vp"), vpData = (vpOf && newestOut(vpOf.id)?.volumeProfile) || null, look = nodesOut?.look;
  const nodeBars = profile && profileWidth > 0 && !(vpData && (vpData.settings.side === 1) === look?.right) ? profileWidth : 0;
  profileRef.current = nodeBars > 0 || !!vpData;
  useEffect(() => { handles.current?.nodes.setNodes(nodes, profile, nodeBars, look, wide); }, [wide, nodes, profile, nodeBars, look?.right, look?.numbers, look?.opacity, themeVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { handles.current?.vp.set(vpData); }, [vpData, themeVersion]);
  // A profile on the right gets room of its own: the newest candle stands to the left of it, not under it.
  const room = Math.max(vpData?.settings.side === 1 ? vpData.settings.width! / 100 : 0, nodeBars > 0 && look?.right ? nodeBars : 0), hadRoom = useRef(0);
  useEffect(() => {
    const had = hadRoom.current;
    const timer = window.setTimeout(() => {
      const scale = handles.current?.chart.timeScale(), view = scale?.getVisibleLogicalRange(), count = payload?.bars.length ?? 0;
      if (!scale || !view || !count || view.to < count - 1) return;   // somebody is looking at older candles: leave the view
      hadRoom.current = room;
      if (!room && !had) return;
      // Held in pixels, so zooming keeps the gap as wide as the profile; a new width of the chart works it out again.
      const bar = scale.width() / Math.max(1, view.to - view.from);
      scale.applyOptions({ rightOffsetPixels: Math.round(room ? room * scale.width() + bar : 5 * bar) });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [room, scaleWidth, payload?.symbol, payload?.interval, cells]); // eslint-disable-line react-hooks/exhaustive-deps
  // Only finished candles are marked, so the marks are worked out again only when one finishes or older ones arrive.
  const finished = absorptionOf && trades ? trades.bars.reduce((n, b) => n + (b.complete ? 1 : 0), 0) : 0;
  const absorbed = useMemo(() => (absorptionOf && tradesRef.current ? computeIndicator(absorptionOf, [], "5m", true, 2, tradesRef.current).absorbed! : []),
    [absorptionOf, finished, footprint?.base, footprint?.rowSize]);
  // Whether the low or high of each marked candle still holds: looked at again when the forming candle reaches further.
  const forming = live && liveBar && payload === livePayload.current ? liveBar : null;
  const marks = useMemo(() => {
    if (!absorbed.length || !payload) return [];
    const bars: Bar[] = payload.bars.map((b) => (forming && b.time === forming.time ? forming : b));
    if (forming && forming.time > (bars[bars.length - 1]?.time ?? 0)) bars.push(forming);
    const at = new Map(bars.map((b, i) => [b.time, i]));
    return absorbed.flatMap((m) => { const i = at.get(m.time); if (i === undefined) return []; const after = brokenAfter(m, bars, i); return [{ ...m, broken: after !== null, after: after ?? bars.length - 1 - i }]; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [absorbed, payload, forming?.time, forming?.low, forming?.high]);
  useEffect(() => { handles.current?.nodes.setMarks(marks); }, [marks, themeVersion]);

  // Whole days (D-144): the range options expected, and the quarters of the day.
  const expectedOf = indicators.find((c) => c.kind === "expected"), quartersIn = indicators.find((c) => c.kind === "quarters"), quarterMode = quartersIn ? cleanParams("quarters", quartersIn.params).ny! >= 0.5 : null, indexed = symbol?.symbol === "BTC" || symbol?.symbol === "ETH" ? symbol.symbol : null, seconds = payload && payload.bars.length > 1 ? payload.bars[payload.bars.length - 1]!.time - payload.bars[payload.bars.length - 2]!.time : 0, inDay = seconds > 0 && seconds < 86_400;
  const [vols, setVols] = useState<{ coin: string; days: Map<number, number> } | null>(null), wantVols = expectedOf && indexed ? indexed : null;
  useEffect(() => {
    if (!wantVols) return;
    let on = true;
    const load = () => dvol(wantVols).then((list) => { if (on) setVols({ coin: wantVols, days: new Map(list.map((d) => [d.time, d.value])) }); }, () => { /* tried again below; the readout says that it is missing */ });
    void load();
    const timer = window.setInterval(() => void load(), 1_800_000);
    return () => { on = false; window.clearInterval(timer); };
  }, [wantVols]);
  const ranges = useMemo(() => {
    if (!expectedOf || !payload || !inDay || !vols || vols.coin !== payload.symbol) return [];
    const bars = forming && forming.time > (payload.bars[payload.bars.length - 1]?.time ?? 0) ? [...payload.bars, forming] : payload.bars;
    return dayRanges(bars, vols.days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expectedOf !== undefined, payload, inDay, vols, forming?.time]);
  useEffect(() => {
    const bars = payload?.bars ?? [], times = bars.map((b) => b.time), last = forming && forming.time > (times[times.length - 1] ?? 0) ? forming.time : times[times.length - 1] ?? 0;
    if (last !== times[times.length - 1]) times.push(last);
    handles.current?.days.set(ranges, quarterMode !== null && inDay && times.length ? quartersOf(Math.max(times[0]!, last - 200 * 86_400), last + seconds * 60, quarterMode) : [], times, digits);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ranges, quarterMode, payload, inDay, forming?.time, themeVersion, digits]);

  // Theme changed (D-087): re-apply colours without moving the view.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    h.chart.applyOptions({ ...priceLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border } });
    h.candles.applyOptions(candleStyle(chartStyle));
    h.chart.applyOptions({
      crosshair: { mode: chartStyle.magnet ? CrosshairMode.Magnet : CrosshairMode.Normal },
    });
    h.chart.priceScale("right").applyOptions({ mode: compare ? PriceScaleMode.Percentage : SCALE_MODE[chartStyle.scale] });
    applyLook(h, chartStyle);   // the theme's options above know nothing of what was chosen for this chart
    const bars = payload?.bars ?? [];
    if (bars.length) {
      const view = h.chart.timeScale().getVisibleLogicalRange();
      h.candles.setData(display(bars));
      if (view) h.chart.timeScale().setVisibleLogicalRange(view);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeVersion, chartStyle.candle, chartStyle.scale, chartStyle.magnet, chartStyle.grid, !!compare]);

  const lookKey = JSON.stringify(chartStyle.look ?? {}), spacing = chartStyle.look?.["candles.spacing"];
  useEffect(() => {
    if (handles.current) applyLook(handles.current, chartStyle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKey, themeVersion, chartStyle.candle, chartStyle.grid]);
  // The width of a candle moves the view, so it is set only when it was chosen.
  useEffect(() => {
    const h = handles.current;
    if (h && typeof spacing === "number") h.chart.timeScale().applyOptions({ barSpacing: spacing });
  }, [spacing, payload?.symbol, payload?.interval]);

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
    const chosen = selectedDrawing();
    h.draw.set(times, items, sym ? waitingAlarms(sym).map((a) => ({ id: a.id, price: a.price })) : [], chosen && chosen.symbol === sym ? chosen.id : null);
    // The moved copy shown while dragging gives way to the saved drawing.
    if (!busy.current && !anchors.current.length) h.draw.setPreview(null);
  }, [payload, symbol?.symbol, drawVersion, themeVersion]);
  // Changing the tool or the market drops a half-placed drawing.
  useEffect(() => {
    anchors.current = [];
    const layer = handles.current?.draw;
    if (!layer) return;
    layer.clickable = tool === "none";
    layer.setPreview(null);
  }, [tool, symbol?.symbol]);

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
  const foot = cells && bar ? footByTime.get(bar.time) : undefined;
  // The rows as drawn, so the readout names the outlined row and the row under the mouse (D-139).
  const rowSize = shownRows.size || footprint?.rowSize || 1, drawnRows = foot && handles.current ? handles.current.foot.rows(foot) : undefined;
  const row = drawnRows && hoverPrice !== null && hovered?.time === bar?.time
    ? drawnRows.levels.find((l) => hoverPrice >= l.price && hoverPrice < l.price + rowSize) : undefined;
  const signed = (v: number) => `${v > 0 ? "+" : ""}${compact(v)}`;
  const valueText = (c: IndicatorConfig) => {
    if (isTradePane(c)) {
      if (!foot) return "–";
      if (c.kind === "delta") return signed(foot.delta);
      const since = foot.cumulative_from;
      return `${signed(foot.cumulative_delta)}${since !== undefined && since % 86_400 !== 0 ? ` since ${formatClock(since, zone, false)}, not midnight UTC` : ""}`;
    }
    if (c.kind === "absorption") {
      if (!cells) return "on footprint charts only";
      const holding = marks.filter((m) => !m.broken).length;
      return marks.length ? `${marks.length} ${marks.length === 1 ? "mark" : "marks"}, ${holding} still ${holding === 1 ? "holds" : "hold"}` : "no marks";
    }
    if (c.kind === "spotdelta" || c.kind === "divergence") {
      if (!takerStep) return "only on the exchange's own timeframes";
      if (!takerRef.current) return "loading";
      if (c.kind === "divergence") return `${outputs.get(c.id)?.divergences?.length ?? 0} found`;
      const [perp, spot] = outputs.get(c.id)!.lines.map((l) => l.values[barIndex]);
      return `perp ${perp == null ? "not loaded" : compact(perp)} · spot ${!takerRef.current.spot ? "no spot market" : spot == null ? "not loaded" : compact(spot)}`;
    }
    if (c.kind === "bubbles") {
      const b = bubbleRef.current;
      return b.since === null ? "waiting for trades" : `${b.shown} since ${formatClock(b.since / 1000, zone, false)}`;
    }
    if (c.kind === "liq") {
      const at = outputs.get(c.id)?.liquidations?.perBar[barIndex], heard = liqRef.current;
      const began = heard?.recorded?.from ?? heard?.since;
      if (!heard || !began) return "waiting for the stream";
      const min = cleanParams("liq", c.params).min!, total = (long: boolean) => compact(heard.list.reduce((a, x) => a + (x.long === long && x.usd >= min ? x.usd : 0), 0));
      return `${at ? `this candle: longs $${compact(at.long)}, shorts $${compact(at.short)} · ` : ""}since ${heard.recorded ? `${formatFull(began / 1000, zone).slice(5, 16)} (your recorder; gaps left blank)` : formatClock(began / 1000, zone, false)}: longs $${total(true)}, shorts $${total(false)}, at least`;
    }
    if (c.kind === "quarters") return inDay ? "" : "on charts below one day only";
    if (c.kind === "expected") {
      if (!indexed) return "for Bitcoin and Ether only";
      if (!inDay) return "on charts below one day only";
      const r = [...ranges].reverse().find((x) => !bar || x.from <= bar.time), over = ranges.filter((x) => x.inside !== null);
      return r ? `± ${(r.move * 100).toFixed(2)} % a day${over.length ? ` · ${over.filter((x) => x.inside).length} of ${over.length} days closed inside` : ""}` : vols ? "–" : "loading…";
    }
    if (c.kind === "vp") {
      const s = vpSummary, r = hoverPrice !== null ? handles.current?.vp.rowAt(hoverPrice) : undefined;
      if (!s?.profile) return "no candles in this range";
      const from = !s.traded ? "estimated from candles" : s.traded === s.used ? "from trades" : `${s.traded} of ${s.used} candles from trades`;
      return `POC ${s.poc.toFixed(digits)} · value area ${s.val.toFixed(digits)}–${s.vah.toFixed(digits)} · ${s.used} candles, ${from}${s.partial ? " · loaded candles only" : ""}${r ? ` · ${compact(r.volume)} at ${r.from.toFixed(digits)}–${r.to.toFixed(digits)}, ${(r.share * 100).toFixed(1)}%` : ""}`;
    }
    if (c.kind === "hvn") {
      const r = hoverPrice !== null ? handles.current?.nodes.rowAt(hoverPrice) : undefined;
      return `${nodes.map((n) => n.peak.toFixed(digits)).join(" / ") || "–"}${r ? ` · ${compact(r.volume)} at ${r.from.toFixed(digits)}–${r.to.toFixed(digits)}, ${(r.share * 100).toFixed(1)}%` : ""}`;
    }
    const out = newestOut(c.id);
    if (!out || barIndex < 0) return "";
    // Key levels carry their own names and values on the price scale.
    if (c.kind === "levels") return "";
    const parts = out.lines.map((l) => l.values[barIndex]).concat(out.histogram ? [out.histogram.values[barIndex]] : []);
    return parts.map((v) => (v == null ? "–" : v.toFixed(out.precision))).join(" / ");
  };

  // The other market's line. It follows its own live candles, so that both move together.
  useEffect(() => {
    const h = handles.current;
    if (!h || !compare?.bars.length) return;
    const line = h.chart.addSeries(LineSeries, { color: palette.orange, lineWidth: 2, priceLineVisible: false, title: compare.symbol });
    line.setData(compare.bars.map((b) => ({ time: b.time as UTCTimestamp, value: b.close })));
    let from = compare.bars[compare.bars.length - 1]!.time;
    const feed = compare.live;
    // The feed fills in older candles after newer ones have arrived: the line only takes what is as new as its end.
    const off = feed?.subscribe(() => {
      for (const b of [...feed.bars.values()].filter((x) => x.time >= from).sort((x, y) => x.time - y.time)) { line.update({ time: b.time as UTCTimestamp, value: b.close }); from = b.time; }
    });
    return () => {
      off?.();
      if (handles.current === h) h.chart.removeSeries(line);
    };
  }, [compare, themeVersion]);

  return (
    <div className="chart-wrap">
      <div id={pid("readout")} className="readout" aria-live="off">
        {bar && payload && (
          <>
            <b>
              {payload.symbol} {payload.interval}
            </b>
            <b className="wide-only">{bar.trade_date ? `Trade date ${bar.trade_date}` : formatFull(bar.time, zone)}</b>
            <b className={direction}>O {bar.open.toFixed(digits)}</b>
            <b className={direction}>H {bar.high.toFixed(digits)}</b>
            <b className={direction}>L {bar.low.toFixed(digits)}</b>
            <b className={direction}>C {bar.close.toFixed(digits)}</b>
            <b className={direction}>V {grouped(bar.volume, 0, 3)}</b>
            <b className="wide-only">{homeOf(symbol) && bar.session !== "day" ? (bar.session === "rth" ? "Exchange open" : "Exchange closed") : SESSION_NAMES[bar.session] ?? ""}</b>
            {bar.provisional && <b>PROVISIONAL: still forming, built from completed shorter bars</b>}
            {foot && <b id={pid("fp-readout")} className={foot.delta >= 0 ? "up" : "down"}>Δ {signed(foot.delta)}</b>}
            {foot && <b>POC {(drawnRows?.poc ?? foot.poc).toFixed(digits)}</b>}
            {foot && <b id={pid("fp-rows")}>Rows of {Number(rowSize.toPrecision(6))}{shownRows.numbers === "delta" && ", Δ per row"}</b>}
            {row && <b>Row {row.price.toFixed(digits)}: {compact(row.bid)} sold × {compact(row.ask)} bought</b>}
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
      {sky !== "none" && <SkyCanvas kind={sky as SkyId} seed={seedOf(pid("chart"))} />}
      <div id={pid("chart")} className={`chart${tool === "erase" ? " erasing" : tool !== "none" ? " drawing" : ""}`} ref={container} onContextMenu={lookAt} />
      {hovered && cells && <AbsorptionCard marks={marks.filter((m) => m.time === hovered.time)} bar={footByTime.get(hovered.time)} coin={symbol?.symbol ?? ""} digits={digits}
        at={() => { const h = handles.current, x = h?.chart.timeScale().timeToCoordinate(hovered.time as Time), y = h?.candles.priceToCoordinate(hovered.high); return x == null || y == null ? null : { x, y, width: container.current?.clientWidth ?? 0, height: container.current?.clientHeight ?? 0 }; }} />}
      {panes.map((c, i) => paneTops[i + 1] !== undefined && (
        <div key={c.id} className="pane-label" data-indicator={c.id} style={{ top: paneTops[i + 1]! + 2, ...(i === panes.length - 1 && { left: 52 }) /* beside the library's logo */ }}>
          {indicatorTitle(c)}{c.kind !== "volume" && <> <span>{valueText(c)}</span></>}
        </div>
      ))}
    </div>
  );
}
