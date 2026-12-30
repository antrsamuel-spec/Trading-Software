/** One chart window: its own market, timeframe, chart type, gamma, heatmap, indicators and replay. */
import type { Bar } from "../api";
import { chunkDays, joinOlder, MOST_OLDER } from "../chart/older";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { createPortal } from "react-dom";
import { actionFor } from "../chart/shortcuts";
import { TradeTapePanel } from "./TradeTapePanel";
import { CANDLE_DEMOS, FOOTPRINT_DEMOS, type DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import { LearnLink } from "../academy/LearnLink";
import { BOOK_PROFILE, CHART_VIEW_HINTS, CHART_VIEWS, type ChartView } from "../academy/parse";
import { TOOL, toolTitle, type Tool } from "../chart/drawTools";
import { allSetups, saveSetups, loadSetups, type Setup } from "../chart/setups";
import { indicatorTitle } from "../chart/indicators";
import { indicatorBox, indicatorColor, withValues } from "../chart/indicatorSettings";
import { lookModel, themeColor, type Look } from "../chart/look";
import { palette } from "../theme";
import { LookBoxes, type LookStart } from "./LookBoxes";
import { CANDLE_STYLES, SCALES, type CandleStyle, type ChartStyle, type PriceScaleKind } from "../chart/style";
import { ApiError, api, type BarsResponse, type DataSelection, type ExecutionSettings, type Freshness, type GammaResponse, type Meta } from "../api";
import { type CellSettings, type ChartType } from "../chart/layouts";
import { formatIso, type Zone } from "../format";
import { usePid } from "../ids";
import { DataSelector, normalizeDays, sourceFor } from "./DataSelector";
import { GammaPanel, gammaLines } from "./GammaPanel";
import { HeatmapStatus, useHeatmap } from "./HeatmapPanel";
import { FreshnessBadge } from "./FreshnessBadge";
import { IndicatorMenu, type Extra } from "./IndicatorMenu";
import { Pop, SHOW } from "./Pop";
import { useWindowSlots } from "./WindowTools";
import { LiveBadge, useCandleFeed } from "./LiveBadge";
import { REPLAY_HIDDEN } from "../chart/replay";
import { ReplayBar } from "./ReplayBar";
import { LiveHeatmapPanel, type Slots } from "./LiveHeatmapPanel";
import { LiveScreenPanel } from "./LiveScreenPanel";
import { Grip } from "./Tiles";
import { type IndicatorConfig } from "../chart/indicators";
import { useFootprint } from "../live/useFootprint";
import { footColor, footprintChartModel, splitLook } from "../chart/footprintSettings";
import { useThemeVersion } from "../theme";
import { PriceChart } from "./PriceChart";
import { Guard } from "./Guard";

/** Candles and footprints are the same chart; only these take drawings, alarms and indicators. */
const hasCandles = (c: CellSettings) => c.chartType === "candles" || c.chartType === "footprint";
/** The footprint's own panes. */
const DELTA: IndicatorConfig = { id: "fpdelta", kind: "delta", params: {} }, CUM_DELTA: IndicatorConfig = { id: "fpcum", kind: "cumdelta", params: {} };
const NO_NOTES = { markers: [], lines: [], overlays: [], bands: [], zones: [], focus: null };

const FRESHNESS_POLL_MS = 30_000;
const BARS_POLL_MS = 60_000;
/** The timeframes of the number keys. */
const NUMBERED = ["1m", "5m", "15m", "30m", "1h", "2h", "4h", "1d"];

interface PanelProps {
  meta: Meta;
  zone: Zone;
  visible: boolean;
  index: number;
  settings: CellSettings;
  onSettings: (patch: Partial<CellSettings>) => void;
  demo: DemoRequest | null;
  execution?: ExecutionSettings;
  onLookAll?: (look: Look) => void;
  onDemo?: (key: string, result: DemoResult | "loading") => void;
  multi: boolean;
  maximized: boolean;
  floating?: boolean;
  onFloat?: () => void;
  onMaximize: () => void;
  onClose?: () => void;
  /** Keyboard shortcuts act on this chart (D-108) */
  active: boolean;
  onActivate: () => void;
  /** Drawing tool of the floating bar, shared by every chart (D-121). */
  tool: Tool;
  onToolDone: () => void;
}

/** One chart of the layout: its own market, timeframe, chart type, gamma, heatmap and indicators. */
export function ChartPanel({ meta, zone, visible, index, settings, onSettings, demo = null, execution, onDemo, multi, maximized, floating = false, onFloat, onMaximize, onClose, active, onActivate, onLookAll,
  tool, onToolDone }: PanelProps) {
  const pid = usePid();
  const { selection, chartType, gamma: showGamma, heatmap: heatMode, indicators, paneSizes, live, ticking, screen, style, footprint: fp } = settings;
  const isFootprint = chartType === "footprint", candles = hasCandles(settings);
  /** A footprint's thin candles are always the real ones. */
  const plain = useMemo<ChartStyle>(() => ({ ...style, candle: "candles" }), [style]);
  const [fitKey, setFitKey] = useState(0);
  const setStyle = (patch: Partial<ChartStyle>) => onSettings({ style: { ...style, ...patch } });
  const [looking, setLooking] = useState<LookStart | null>(null), closeLooking = useCallback(() => setLooking(null), []);
  // The boxes of one indicator (D-170); gone when the indicator is removed.
  const [tuning, setTuning] = useState<(LookStart & { id: string }) | null>(null), closeTuning = useCallback(() => setTuning(null), []);
  const tune = (id: string, x: number, y: number) => setTuning({ id, section: null, x, y });
  const tuningOf = tuning ? settings.indicators.find((c) => c.id === tuning.id) : undefined, tuned = tuningOf ? indicatorBox(tuningOf) : null;
  // A row height belongs to one market.
  const setSelection = (next: DataSelection) => onSettings({ selection: next, ...(next.symbol !== selection.symbol && fp.rowSize ? { footprint: { ...fp, rowSize: 0 } } : {}) });
  const [payload, setPayload] = useState<BarsResponse | null>(null);
  const [keepView, setKeepView] = useState(false);
  const [freshness, setFreshness] = useState<Freshness | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [error, setError] = useState<string | null>(null), [split, setSplit] = useState<string | null>(null); // a share split is news, not a fault (D-146)
  const themeVersion = useThemeVersion();
  const [gamma, setGamma] = useState<GammaResponse | null>(null);
  const requestId = useRef(0);
  const signature = useRef<string | null>(null);
  // Bars of another market or timeframe are never shown under the current selection's name, not even
  // while the new ones load (F-066): a slow load used to leave BTC's prices under "ETH 5m".
  const shown = payload && payload.symbol === selection.symbol && payload.interval === selection.interval ? payload : null;

  // Candles from before the loaded range, fetched as the chart is scrolled left (item 24).
  const olderKey = `${selection.symbol}|${selection.interval}|${selection.source}|${selection.days}`;
  const [older, setOlder] = useState<{ key: string; bars: Bar[]; note: "" | "loading" | "start" | "full" | "failed" }>({ key: olderKey, bars: [], note: "" });
  const past = older.key === olderKey ? older : null;
  const full = useMemo(() => (shown && past?.bars.length ? { ...shown, bars: joinOlder(past.bars, shown.bars) } : shown), [shown, past?.bars]);
  const fullRef = useRef(full);
  fullRef.current = full;
  const asking = useRef<string | null>(null), failedAt = useRef(0);
  const loadOlder = () => {
    const have = fullRef.current;
    if (!have?.bars.length || asking.current === olderKey || past?.note === "start" || past?.note === "full" || Date.now() - failedAt.current < 10_000) return;
    const before = past?.bars ?? [], end = have.bars[0]!.time;
    asking.current = olderKey;
    setOlder({ key: olderKey, bars: before, note: "loading" });
    api.olderBars(selection, chunkDays(selection.interval), end).then((data) => {
      const found = data.bars.filter((b) => b.time < end);
      setOlder((was) => (was.key !== olderKey ? was : { key: olderKey, bars: [...found, ...was.bars], note: !found.length ? "start" : found.length + was.bars.length >= MOST_OLDER ? "full" : "" }));
    }).catch(() => {
      failedAt.current = Date.now();
      setOlder((was) => (was.key !== olderKey ? was : { ...was, note: "failed" }));
    }).finally(() => { if (asking.current === olderKey) asking.current = null; });
  };
  const shownRef = useRef(shown);
  shownRef.current = shown;
  // Replay (item 19): while it runs the chart gets the replayed candles only, and nothing live.
  const [replaying, setReplaying] = useState(false), [frame, setFrame] = useState<BarsResponse | null>(null);
  useEffect(() => { setReplaying(false); setFrame(null); }, [selection.symbol, selection.interval, selection.source, chartType]);
  const replay = replaying ? frame : null;
  // The first replayed frame opens a fresh view at its newest candle; later ones keep the view.
  const followed = useRef(false);
  useEffect(() => { followed.current = !!replay; if (!replaying) setKeepView(false); }, [replay, replaying]);

  const load = useCallback(
    async (refresh: boolean) => {
      const id = ++requestId.current;
      try {
        const data = await api.bars(selection);
        if (id !== requestId.current) return; // a newer selection superseded this one
        const last = data.bars[data.bars.length - 1];
        const sig = last ? `${data.bars.length}:${last.time}:${last.close}:${last.volume}` : "empty";
        if (!refresh || sig !== signature.current) {
          // The loaded range moves on with time: what drops off its far end stays with the older candles.
          const was = shownRef.current?.bars ?? [], first = data.bars[0]?.time ?? 0;
          if (refresh) setOlder((o) => (o.bars.length ? { ...o, bars: [...o.bars.filter((b) => b.time < first), ...was.filter((b) => b.time < first && b.time > o.bars[o.bars.length - 1]!.time)] } : o));
          setKeepView(refresh);
          setPayload(data);
        }
        signature.current = sig;
        setFreshness(data.freshness);
        setUnreachable(false);
        const splits = data.warnings.filter((w) => w.includes(" share split on ")), faults = data.warnings.filter((w) => !splits.includes(w));
        setSplit(splits.join(" ") || null); setError(faults.join(" ") || null);
      } catch (e) {
        if (id !== requestId.current) return;
        const message = e instanceof ApiError ? e.message : String(e);
        setError(message);
        if (!refresh) {
          // Never leave another selection's candles under this selection's name.
          signature.current = null;
          setPayload(null); setSplit(null);
          setFreshness({
            status: "no_data", data_as_of: null, checked_at: "", market_reference: "", market_open: false,
            staleness_minutes: null, threshold_minutes: meta.max_staleness_minutes, message,
          });
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selection.symbol, selection.interval, selection.source, selection.days, meta.max_staleness_minutes],
  );

  useEffect(() => {
    if (!candles) return;
    void load(false);
    const timer = window.setInterval(() => void load(true), BARS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [load, candles]);

  // Re-ask the server how old the data on screen is, without refetching it.
  useEffect(() => {
    const timer = window.setInterval(async () => {
      const asOf = shown?.freshness.data_as_of;
      if (!asOf) return;
      try {
        setFreshness(await api.freshness(selection.symbol, asOf));
        setUnreachable(false);
      } catch {
        setUnreachable(true);
      }
    }, FRESHNESS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [shown, selection.symbol]);

  const levels = useMemo(
    () => (showGamma && gamma && gamma.symbol === selection.symbol ? gammaLines(gamma) : []),
    [showGamma, gamma, selection.symbol, themeVersion],
  );
  // A new demonstration switches the chart to what it needs (the user can change it afterwards).
  useEffect(() => {
    if (!demo) return;
    const s = demo.stop;
    onSettings({
      chartType: s.type,
      ...(s.type === "candles" ? { gamma: s.gamma } : {}),
      selection: {
        symbol: s.symbol,
        interval: s.interval,
        source: sourceFor(meta, s.symbol, selection.source),
        days: normalizeDays(meta, s.interval, s.days ?? meta.default_lookback_days[s.interval] ?? selection.days),
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo?.key]);

  const symbolInfo = meta.symbols.find((s) => s.symbol === selection.symbol);
  const foot = useFootprint({ on: isFootprint && visible, spec: symbolInfo, interval: selection.interval, rowSize: fp.rowSize,
    candles: shown?.bars ?? null, stream: !demo });
  const footView = useMemo(() => (isFootprint ? { bars: foot.bars, base: foot.data, rowSize: foot.rowSize ?? 1, need: foot.need, ...(fp.look ? { look: fp.look } : {}) } : null),
    [isFootprint, foot.bars, foot.data, foot.rowSize, foot.need, fp.look]);

  const demoResult = useMemo(() => {
    if (demo?.stop.type === "footprint") {
      const explain = FOOTPRINT_DEMOS[demo.stop.demo];
      return explain && foot.data?.bars.length ? explain({ bars: foot.data.bars, rowSize: foot.data.row_size, symbol: symbolInfo, zone }) : null;
    }
    const fn = demo && demo.stop.type === "candles" ? CANDLE_DEMOS[demo.stop.demo] : undefined;
    if (!fn || !payload || payload.symbol !== selection.symbol || payload.interval !== selection.interval) return null;
    return fn({ bars: payload.bars, symbol: meta.symbols.find((x) => x.symbol === payload.symbol), interval: payload.interval, zone,
      rolls: payload.rolls, observed: payload.observed_rolls, execution });
  }, [demo, payload, selection.symbol, selection.interval, meta.symbols, zone, execution, foot.data, symbolInfo]);
  useEffect(() => {
    if (demo) onDemo?.(demo.key, demoResult ?? (demo.stop.type === "footprint" && foot.error ? { annotations: NO_NOTES, notes: [foot.error], ok: false } : "loading"));
  }, [demo, demoResult, onDemo, foot.error]);

  // The newest candle follows every trade (D-099); an Academy demonstration keeps the candles it explains.
  const liveCandles = useCandleFeed(candles && ticking && visible && !demo && selection.source === "binance"
    ? symbolInfo?.binance_symbol : null, selection.interval);

  const heat = useHeatmap(selection.symbol, selection.interval, candles ? heatMode : "off",
    shown?.bars ?? null, visible);
  const heatProps = useMemo(() => ({ cells: heat.cells, sample: heat.sample }), [heat.cells, heat.sample]);

  // Another market over the price chart (brief item 40): its candles once, then its own live feed.
  const compare = candles && !isFootprint && settings.compare && settings.compare !== selection.symbol ? settings.compare : "";
  // Candles asked for with one interval are never drawn over a chart of another.
  const overKey = `${compare}|${selection.interval}|${selection.source}|${selection.days}`;
  const overFeed = useCandleFeed(compare && ticking && visible && !demo && selection.source === "binance" ? meta.symbols.find((x) => x.symbol === compare)?.binance_symbol : null, selection.interval);
  const [overBars, setOverBars] = useState<{ key: string; symbol: string; bars: BarsResponse["bars"] } | null>(null);
  useEffect(() => {
    if (!compare) { setOverBars(null); return; }
    let wanted = true;
    api.bars({ ...selection, symbol: compare }).then((d) => { if (wanted) setOverBars({ key: overKey, symbol: compare, bars: d.bars }); }).catch(() => { if (wanted) setOverBars(null); });
    return () => { wanted = false; };
  }, [overKey]);
  const over = useMemo(() => (compare && overBars?.key === overKey ? { symbol: overBars.symbol, bars: overBars.bars, live: overFeed } : null), [overBars, compare, overKey, overFeed]);

  const stale = freshness?.status === "stale";
  const quality = shown?.quality;
  const prefix = pid("").replace(/-$/, "");
  const [slots, setSlots] = useState<Slots>({ settings: null, status: null });
  const settingsSlot = useCallback((el: HTMLElement | null) => setSlots((x) => ({ ...x, settings: el })), []);
  const statusSlot = useCallback((el: HTMLElement | null) => setSlots((x) => ({ ...x, status: el })), []);
  const drawnIndicators = useMemo(() => (isFootprint ? [...indicators, ...(fp.delta ? [DELTA] : []), ...(fp.cumdelta ? [CUM_DELTA] : [])] : indicators),
    [isFootprint, indicators, fp.delta, fp.cumdelta]);
  const extras: Extra[] = [
    ...(symbolInfo?.binance_symbol ? [{ id: "book", label: BOOK_PROFILE, where: "behind the price", on: heatMode === "book", set: (on: boolean) => onSettings({ heatmap: on ? "book" : "off" }),
      description: "The order book behind the candles: where orders waited, recorded every 10 s while a chart shows it (kept 7 days), and the waiting orders now at the right edge" }] : []),
    ...(isFootprint ? [
      { id: "delta", label: "Delta", where: "own pane", on: fp.delta, set: (on: boolean) => onSettings({ footprint: { ...fp, delta: on } }), description: "Bought minus sold volume of each candle" },
      { id: "cumdelta", label: "Cumulative delta", where: "own pane", on: fp.cumdelta, set: (on: boolean) => onSettings({ footprint: { ...fp, cumdelta: on } }), description: "Running total of delta, restarting at midnight UTC" },
    ] : []),
  ];

  /** Puts the cursor into a field, opening the drawer it is in. */
  const reach = (id: string) => {
    const field = document.getElementById(id);
    field?.closest(".pop[hidden]")?.dispatchEvent(new Event(SHOW));
    window.setTimeout(() => field?.focus(), 0);
  };

  // Keyboard shortcuts for the active chart (D-108). Ignored while typing in a field.
  const intervals = meta.intervals;
  const keyState = useRef({ selection, intervals, chartType });
  keyState.current = { selection, intervals, chartType };
  useEffect(() => {
    if (!active || !visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const { selection: sel, intervals: all, chartType: type } = keyState.current;
      const ivs = all.filter((v) => NUMBERED.includes(v));   // the number keys keep the timeframes they always had
      const k = e.key.toLowerCase();
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= ivs.length && type !== "liveheat" && type !== "livescreen" && type !== "tape") {
        const interval = ivs[n - 1]!;
        onSettings({ selection: { ...sel, interval, days: normalizeDays(meta, interval, sel.days) } });
      } else if (actionFor(k) === "interval") {
        reach(pid("interval-type"));
      } else if (actionFor(k) === "symbol") {
        e.preventDefault();
        reach(pid("symbol"));
      } else if ((type === "candles" || type === "footprint") && actionFor(k) === "fit") setFitKey((x) => x + 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, visible]);

  const [setups, setSetups] = useState<Setup[]>(allSetups);
  const applySetup = (id: string) => {
    if (id === "__save") {
      const name = window.prompt("Name for this setup (timeframe, style and indicators of this chart):", "My setup")?.trim();
      if (!name) return;
      const own = [...loadSetups().filter((x) => x.name !== name),
        { id: `u${Date.now().toString(36)}`, name, interval: selection.interval, style, indicators }];
      saveSetups(own);
      setSetups(allSetups());
      return;
    }
    if (id.startsWith("__del:")) {
      saveSetups(loadSetups().filter((x) => x.id !== id.slice(6)));
      setSetups(allSetups());
      return;
    }
    const st = setups.find((x) => x.id === id);
    if (!st) return;
    const interval = st.interval && intervals.includes(st.interval) ? st.interval : selection.interval;
    onSettings({ style: { ...st.style }, indicators: st.indicators.map((i) => ({ ...i, params: { ...i.params } })), paneSizes: {},
      selection: { ...selection, interval, days: normalizeDays(meta, interval, selection.days) } });
  };

  const alwaysOpen = meta.symbols.find((x) => x.symbol === selection.symbol)?.always_open ?? true;
  const provisional = !!shown?.bars[shown.bars.length - 1]?.provisional && !liveCandles;

  // In a window of the desktop (D-193) the bar lives in the drawer behind the gear, and the badges on the line beside it.
  const win = useWindowSlots();
  const inWindow = (bar: ReactElement) => (win ? win.tools && createPortal(bar, win.tools) : bar);
  const more = (grid: ReactElement) => (win ? <div id={pid("chart-settings")} className="chart-more">{grid}</div> : (
    <Pop id={pid("settings")} panelId={pid("chart-settings")} name={`Settings of chart ${index + 1}`} keep visible={visible} title="Everything else this chart can do"
      label={<><span className="long">Settings</span><span className="short" aria-hidden="true">⋯</span></>}>{grid}</Pop>
  ));
  const status = (
    <span className="bar-status" ref={statusSlot}>
      {candles && liveCandles && <LiveBadge id={pid("live-badge")} feed={liveCandles} loaded={shown} />}
      {candles && <FreshnessBadge id={pid("freshness")} freshness={shown || freshness?.status === "no_data" ? freshness : null} unreachable={unreachable} zone={zone}
        detail={[shown?.continuity, quality && `Data check: ${quality.present_pct}% of expected bars present`,
          shown && `${shown.cache.days_from_cache} of ${shown.cache.days_total} days from this browser's saved copy`].filter(Boolean).join("\n")} />}
    </span>
  );

  return (
    <div className={`chart-cell${multi ? " framed" : ""}${multi && active ? " active" : ""}`} id={pid("chart-cell")} data-cell={index}
      onPointerDownCapture={onActivate}>
      {inWindow(<div className="toolbar chart-bar" data-grip={onClose ? "self" : undefined}>
        {onClose && (multi || floating) && !maximized && <Grip id={pid("grip")} name={`chart ${index + 1}`} />}
        {multi && <b id={pid("cell-title")} className={`cell-no${active ? " active" : ""}`} data-view={chartType}
          title={`Chart ${index + 1}: ${CHART_VIEWS[chartType]} of ${selection.symbol}. ${CHART_VIEW_HINTS[chartType]}.`}>{index + 1}</b>}
        <select id={pid("chart-type")} className="chart-type" aria-label="Chart type" title={CHART_VIEW_HINTS[chartType]} value={chartType}
          onChange={(e) => onSettings({ chartType: e.target.value as ChartType })}>
          {(Object.keys(CHART_VIEWS) as ChartView[]).map((v) => <option key={v} value={v} title={CHART_VIEW_HINTS[v]}>{CHART_VIEWS[v]}</option>)}
        </select>
        <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix={prefix} timeframeButtons part="market" symbolOnly={!candles} />
        {candles && <IndicatorMenu value={indicators} extras={extras} trades={isFootprint} visible={visible} onChange={(next) => onSettings({ indicators: next })} onTune={tune} />}
        {candles && (
          <button type="button" id={pid("fit")} className="btn ghost" title="Show every loaded candle and reset the price scale (also: double-click the price axis)"
            onClick={() => setFitKey((k) => k + 1)}>Fit</button>
        )}
        {more(<div className="pop-grid" ref={settingsSlot}>
            {candles && <button type="button" id={pid("customise")} className="btn" title="Every setting of this chart, each in its own small box. A right click on the chart opens the box of what you click."
              onClick={(e) => setLooking({ section: null, x: e.clientX, y: e.clientY })}>Customise every detail…</button>}
            {candles && <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix={prefix} part="history" />}
            {isFootprint && (
              <label title="Price step of one row. Empty: chosen to fit the timeframe.">
                Row size
                <input id={pid("fp-row-size")} type="number" min={0} step="any" value={fp.rowSize || ""} placeholder={`Automatic${foot.rowSize && !fp.rowSize ? ` (${foot.rowSize})` : ""}`}
                  onChange={(e) => onSettings({ footprint: { ...fp, rowSize: Math.max(0, Number(e.target.value) || 0) } })} />
              </label>
            )}
            {chartType === "candles" && (
              <label title="How candles are drawn. Heikin-Ashi smooths them: their open and close are not real prices (the readout shows the real ones).">
                Style
                <select id={pid("candle-style")} value={style.candle} onChange={(e) => setStyle({ candle: e.target.value as CandleStyle })}>
                  {Object.entries(CANDLE_STYLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            )}
            {candles && !isFootprint && (
              <label title="Draws a second market over this chart. Both then read as percent from the first candle on screen">
                Compare with
                <input key={settings.compare ?? ""} id={pid("compare")} list="market-names" defaultValue={settings.compare ?? ""} size={8} placeholder="ETH"
                  onChange={(e) => { const v = e.target.value.trim().toUpperCase(); if (!v || meta.symbols.some((x) => x.symbol === v)) onSettings({ compare: v }); }} />
              </label>
            )}
            {candles && (<>
              <label title="Logarithmic: equal percentage moves look equally tall. Percent: change from the first visible bar.">
                Scale
                <select id={pid("price-scale")} value={style.scale} onChange={(e) => setStyle({ scale: e.target.value as PriceScaleKind })}>
                  {Object.entries(SCALES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label title="Timeframe, style and indicators saved under a name. The built-in ones are starting points, not advice.">
                Setup
                <select id={pid("setup")} value="" onChange={(e) => applySetup(e.target.value)}>
                  <option value="" disabled>Choose…</option>
                  {setups.map((x) => <option key={x.id} value={x.id}>{x.name}{x.interval ? ` · ${x.interval}` : ""}</option>)}
                  <option value="__save">Save this chart as a setup…</option>
                  {setups.filter((x) => !x.builtIn).map((x) => <option key={`d${x.id}`} value={`__del:${x.id}`}>Delete "{x.name}"</option>)}
                </select>
              </label>
              {symbolInfo?.binance_symbol && (
                <label className="check" title="The newest candle moves with every trade on Binance. For looking only: backtests use finished bars.">
                  <input id={pid("live-candles")} type="checkbox" checked={ticking} onChange={(e) => onSettings({ ticking: e.target.checked })} /> Live candle
                </label>
              )}
              <label className="check" title="Estimated options gamma levels (BTC and ETH, from Deribit)">
                <input id={pid("gamma-toggle")} type="checkbox" checked={showGamma} onChange={(e) => onSettings({ gamma: e.target.checked })} /> Gamma levels (estimate)
              </label>
              <label className="check" title="The crosshair snaps to the close of each candle">
                <input id={pid("magnet")} type="checkbox" checked={style.magnet} onChange={(e) => setStyle({ magnet: e.target.checked })} /> Magnet
              </label>
              <label className="check" title="Grid lines behind the chart">
                <input id={pid("grid")} type="checkbox" checked={style.grid} onChange={(e) => setStyle({ grid: e.target.checked })} /> Grid
              </label>
            </>)}
          </div>)}
        <LearnLink lesson={isFootprint ? "footprint-buttons" : chartType === "livescreen" ? "dom-buttons" : chartType === "liveheat" ? "heatmap-buttons" : chartType === "tape" ? "dom-buttons" : "chart-tour"} />
        {candles && !isFootprint && !demo && <button type="button" id={pid("replay")} className="bar-key bar-word" aria-pressed={replaying} title="Step through past candles as if live"
          onClick={() => { setReplaying(!replaying); setFrame(null); }}>Replay</button>}
        {!win && status}
        {onFloat && !maximized && (
          <button type="button" id={pid("dock")} className="bar-key" aria-pressed={!floating} aria-label={floating ? "Dock this window" : "Let this window float"}
            title={floating ? "Dock: give it its own place in the layout" : "Float: move it freely over the screen"} onClick={onFloat}>{floating ? "⊞" : "⧉"}</button>
        )}
        {(multi || floating) && (
          <button type="button" id={pid("maximize")} className="bar-key" aria-pressed={maximized} aria-label={maximized ? "Back to layout" : "Enlarge"}
            title={maximized ? "Back to the layout" : "Show this chart alone"} onClick={onMaximize}>{maximized ? "▣" : "□"}</button>
        )}
        {onClose && !maximized && <button type="button" id={pid("close")} className="bar-key" aria-label={`Close chart ${index + 1}`} title="Close this window" onClick={onClose}>×</button>}
      </div>)}
      {win?.status && createPortal(status, win.status)}
      {chartType === "liveheat" && (
        <Guard label="This chart" resetKey={`${selection.symbol}:${selection.interval}:${chartType}`}><LiveHeatmapPanel symbol={meta.symbols.find((s) => s.symbol === selection.symbol)} zone={zone} visible={visible}
          settings={live} onSettings={(next) => onSettings({ live: next })} slots={slots} /></Guard>
      )}
      {chartType === "livescreen" && (
        <Guard label="This chart" resetKey={`${selection.symbol}:${selection.interval}:${chartType}`}><LiveScreenPanel symbol={symbolInfo} zone={zone} visible={visible} settings={screen}
          onSettings={(next) => onSettings({ screen: next })} slots={slots} /></Guard>
      )}
      {chartType === "tape" && (
        <Guard label="This chart" resetKey={`${selection.symbol}:${chartType}`}><TradeTapePanel symbol={symbolInfo} zone={zone} visible={visible} look={settings.tape ?? {}} onLook={(tape) => onSettings({ tape })} slots={slots} /></Guard>
      )}
      {candles && (<>
      {(error || stale) && (
        <div id={pid("banner")} className="banner" role="alert">
          {stale ? freshness?.message : error}
        </div>
      )}
      {split && !error && !stale && <div id={pid("split")} className="banner subtle" role="note">{split}</div>}
      {isFootprint && foot.error && <div id={pid("fp-message")} className="banner" role="alert">{foot.error}</div>}
      {tuning && tuned && visible && <LookBoxes model={tuned.model} look={tuned.values} title={indicatorTitle(tuningOf!)} start={tuning} name={`${selection.symbol} ${selection.interval}`}
        themeColor={(key) => indicatorColor(tuningOf!, key, palette, "accent")} onClose={closeTuning}
        onChange={(values) => onSettings({ indicators: indicators.map((c) => (c.id === tuning.id ? withValues(c, values) : c)) })} />}
      {looking && visible && !isFootprint && <LookBoxes model={lookModel} themeColor={(key) => themeColor(key, palette)} look={style.look ?? {}} start={looking} name={`${selection.symbol} ${selection.interval}`} onClose={closeLooking}
        onChange={(look) => setStyle({ look })} {...(onLookAll ? { onAll: onLookAll } : {})} />}
      {/* A footprint chart has the footprint's boxes first, then every chart's; "all charts" hands on only the latter. */}
      {looking && visible && isFootprint && <LookBoxes model={footprintChartModel} themeColor={(key) => (key.startsWith("foot.") ? footColor(key, palette) : themeColor(key, palette))}
        look={{ ...style.look, ...fp.look }} start={looking} name={`${selection.symbol} ${selection.interval}`} onClose={closeLooking}
        onChange={(all) => { const { look, foot } = splitLook(all); onSettings({ style: { ...style, look }, footprint: { ...fp, look: foot } }); }}
        {...(onLookAll ? { onAll: (all: Look) => onLookAll(splitLook(all).look) } : {})} />}
      {replaying && shown && <ReplayBar base={shown} selection={selection} zone={zone} onFrame={setFrame} onClose={() => { setReplaying(false); setFrame(null); }} />}
      {replay && <div className="draw-hint muted" id={pid("replay-note")}>Replay: live data, the order book, gamma levels and feed indicators are off. The prices at the top of the app are still today's.</div>}
      <Guard label="This chart" resetKey={`${selection.symbol}:${selection.interval}`}>
      <PriceChart
        payload={replay ?? full}
        symbol={meta.symbols.find((s) => s.symbol === selection.symbol)}
        zone={zone}
        keepView={replay ? followed.current : keepView}
        onOlder={demo || replay ? undefined : loadOlder}
        live={replay ? null : liveCandles}
        compare={replay ? null : over}
        footprint={replay ? null : footView}
        levels={replay ? [] : levels}
        annotations={demoResult?.annotations ?? null}
        annotationKey={demo ? `${demo.key}:${selection.symbol}:${selection.interval}` : null}
        heatmap={replay ? null : heatProps}
        indicators={replay ? drawnIndicators.filter((c) => !REPLAY_HIDDEN.includes(c.kind)) : drawnIndicators}
        paneSizes={paneSizes}
        onPaneSizes={(sizes) => onSettings({ paneSizes: { ...paneSizes, ...sizes } })}
        chartStyle={isFootprint ? plain : style}
        onLook={(section, x, y) => setLooking({ section: isFootprint && section !== "scales" ? "foot" : section, x, y })}
        onIndicator={tune}
        fitKey={fitKey}
        tool={tool}
        onToolDone={onToolDone}
      />
      </Guard>
      {tool !== "none" && (
        <div className="draw-hint muted" id={pid("draw-hint")}>{toolTitle(TOOL[tool])}. Works in any candle chart. Esc to stop.</div>
      )}
      {past?.note && <div className="draw-hint muted" id={pid("older-note")} role="status">{past.note === "loading" ? "Loading older candles…" : past.note === "start" ? "There is nothing older: this is the first candle." : past.note === "full" ? "That is as far back as one chart holds. Use longer candles to see further." : "Older candles could not be loaded. Scroll again to retry."}</div>}
      {!replay && <HeatmapStatus mode={heatMode} state={heat} zone={zone} {...(style.look ? { look: style.look } : {})} />}
      {showGamma && !replay && <GammaPanel symbol={selection.symbol} zone={zone} visible={visible} onData={setGamma} />}
      {/* A line under the chart only when there is something to say about this chart (D-132). */}
      {(isFootprint || !alwaysOpen || provisional) && <div className="footer">
        {!alwaysOpen && (<>
          <span className="legend"><i className="swatch rth" />RTH 08:30–15:00 CT</span>
          <span className="legend"><i className="swatch eth" />Overnight (ETH)</span>
        </>)}
        {provisional && <span className="legend"><i className="swatch provisional" />Provisional bar (from completed shorter bars)</span>}
        {isFootprint && (
          <span id={pid("fp-info")} className="keep" data-state={foot.streaming ? "live" : "waiting"}
            title="Built from Binance's live trade feed, which merges fills: a few trades can land in the neighbouring candle. Trades load for at most the last 24 hours; older candles stay plain. Scroll back to load more.">
            {!foot.data ? (foot.error ? "No trades loaded" : "Loading the trades…")
              : <>{foot.trades.toLocaleString("en-US")} trades since {formatIso(foot.data.window.start, zone)}{foot.streaming ? ", live" : foot.reconnecting ? ", reconnecting" : demo ? "" : ", not streaming"}</>}
          </span>
        )}
        {isFootprint && foot.data?.history?.loading && !foot.stopped && (
          <span id={pid("fp-history")} className="keep fp-history" title={foot.data.history.error ?? "Binance's trade feed is slow; each hour is downloaded once, and its candles open when it is complete. Hatched candles have no trades yet."}>
            Older: {foot.data.history.ready_hours} of {foot.data.history.total_hours} hours ready{foot.data.history.eta_minutes > 0 && `, ${Math.max(1, Math.round(foot.data.history.eta_minutes))} min left`}
            <progress value={foot.data.history.ready_hours} max={foot.data.history.total_hours} aria-label="Older hours of trades loaded" />
            <button type="button" className="link" id={pid("fp-stop")} onClick={foot.stop}>Stop</button>
          </span>
        )}
        {isFootprint && foot.stopped && (
          <span className="keep fp-history">Older hours not loaded <button type="button" className="link" id={pid("fp-resume")} onClick={foot.resume}>Load them</button></span>
        )}
      </div>}
      <div className="sr-only">
        <span id={pid("continuity")}>{shown?.continuity ?? ""}</span>
        <span id={pid("quality-info")} className="muted">
          {quality &&
            `Data check: ${quality.present_pct}% of expected bars present (${quality.missing} missing` +
              (quality.largest_gap_bars > 1 && quality.largest_gap_start
                ? `, longest gap ${quality.largest_gap_bars} bars from ${formatIso(quality.largest_gap_start, zone)}`
                : "") +
              ")" +
              (quality.calendar_covers_range ? "" : "; holidays before 2026 count as gaps")}
        </span>
        <span id={pid("cache-info")} className="muted">
          {shown &&
            `Cache: ${shown.cache.days_from_cache}/${shown.cache.days_total} days local, ${shown.cache.provider_calls} provider call(s)`}
        </span>
      </div>
      </>)}
    </div>
  );
}

/** True while the user types in a field: shortcuts must not take the keys. */
function typing(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
}
