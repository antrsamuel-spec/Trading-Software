import type { Bar } from "../api";
import { chunkDays, joinOlder, MOST_OLDER } from "../chart/older";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { actionFor } from "../chart/shortcuts";
import { TradeTapePanel } from "./TradeTapePanel";
import { createPortal } from "react-dom";

import { CANDLE_DEMOS, FOOTPRINT_DEMOS, type DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import { Stage } from "./Stage";
import { LearnLink } from "../academy/LearnLink";
import { BOOK_PROFILE, CHART_VIEW_HINTS, CHART_VIEWS, TOUR_INDICATORS, type ChartView, type TourView } from "../academy/parse";
import { clearDrawings, drawingsFor, redoDrawing, removeDrawing, selectDrawing, selectedDrawing, subscribeDrawings, undoDrawing } from "../chart/drawings";
import { TOOL, TOOLS, toolTitle, type Tool } from "../chart/drawTools";
import { allSetups, saveSetups, loadSetups, type Setup } from "../chart/setups";
import { indicatorTitle } from "../chart/indicators";
import { indicatorBox, indicatorColor, withValues } from "../chart/indicatorSettings";
import { lookModel, themeColor, type Look } from "../chart/look";
import { palette } from "../theme";
import { LookBoxes, type LookStart } from "./LookBoxes";
import { CANDLE_STYLES, SCALES, type CandleStyle, type ChartStyle, type PriceScaleKind } from "../chart/style";
import { ApiError, api, type BarsResponse, type DataSelection, type ExecutionSettings, type Freshness, type GammaResponse, type Meta } from "../api";
import { CUSTOM, defaultCell, LAYOUT_PRESETS, MAX_CHARTS, cleanWorkspace, loadWorkspace, presetById, saveWorkspace,
  type CellSettings, type ChartType, type Workspace } from "../chart/layouts";
import { formatIso, type Zone } from "../format";
import { IdPrefix, usePid } from "../ids";
import { DataSelector, defaultSymbol, normalizeDays, sourceFor } from "./DataSelector";
import { GammaPanel, gammaLines } from "./GammaPanel";
import { HeatmapStatus, useHeatmap } from "./HeatmapPanel";
import { FreshnessBadge } from "./FreshnessBadge";
import { IndicatorMenu, type Extra } from "./IndicatorMenu";
import { Pop } from "./Pop";
import { LiveBadge, useCandleFeed } from "./LiveBadge";
import { REPLAY_HIDDEN } from "../chart/replay";
import { ReplayBar } from "./ReplayBar";
import { LiveHeatmapPanel, type Slots } from "./LiveHeatmapPanel";
import { LiveScreenPanel } from "./LiveScreenPanel";
import { LayoutIcon } from "./LayoutIcon";
import { Grip, Tiles } from "./Tiles";
import { dock, openFloat, undock, type Float } from "../chart/windows";
import { addTile, evenTiles, reading, removeTile, tilesOf } from "../chart/tiles";
import { newIndicator, type IndicatorConfig } from "../chart/indicators";
import { useFootprint } from "../live/useFootprint";
import { addTab, closeTab, duplicateTab, loadTabs, moveTab, renameTab, reopenTab, saveTabs, switchTab, type Switched, type TabsState } from "../chart/workspaceTabs";
import { WorkspaceTabs } from "./WorkspaceTabs";
import { footColor, footprintChartModel, splitLook } from "../chart/footprintSettings";
import { useThemeVersion } from "../theme";
import { PriceChart } from "./PriceChart";
import { Guard } from "./Guard";
import { DrawingBar } from "./DrawingBar";
import { DrawingOptions } from "./DrawingOptions";

/** Candles and footprints are the same chart; only these take drawings, alarms and indicators. */
const hasCandles = (c: CellSettings) => c.chartType === "candles" || c.chartType === "footprint";
/** The footprint's own panes. */
const DELTA: IndicatorConfig = { id: "fpdelta", kind: "delta", params: {} }, CUM_DELTA: IndicatorConfig = { id: "fpcum", kind: "cumdelta", params: {} };
const NO_NOTES = { markers: [], lines: [], overlays: [], bands: [], zones: [], focus: null };

const FRESHNESS_POLL_MS = 30_000;
const BARS_POLL_MS = 60_000;

interface Props {
  meta: Meta;
  zone: Zone;
  visible: boolean;
  /** Academy demonstration (D-090): sets market, timeframe and chart type, then annotates. */
  demo?: DemoRequest | null;
  /** Academy tour: chart type the first chart has to show (D-103). */
  tourView?: { key: string; view: TourView } | null;
  execution?: ExecutionSettings;
  onDemo?: (key: string, result: DemoResult | "loading") => void;
  /** First market shown (public visitors start on a market they may see, D-091). */
  initialSymbol?: string;
  /** Markets of the visible charts, for the live prices in the top bar (D-107). */
  onCharted?: (symbols: string[]) => void;
  /** A market picked in the top bar: shown in the first chart. `key` changes per pick. */
  pick?: { symbol: string; key: number } | null;
}

/** Id prefix of chart `i`: the first chart keeps the plain ids (checks and Academy tours use them). */
const NUMBERED = ["1m", "5m", "15m", "30m", "1h", "2h", "4h", "1d"];
export function cellPrefix(i: number): string {
  return i === 0 ? "" : `c${i + 1}-`;
}

/** What each chart shows the first time (the first one as before: the default market, 5m). */
export function defaultCells(meta: Meta, first: string): CellSettings[] {
  const other = meta.symbols.some((s) => s.symbol === "ETH") && first !== "ETH" ? "ETH" : first;
  const pick = (symbol: string, interval: string): DataSelection => ({
    symbol, interval, source: sourceFor(meta, symbol, meta.default_source),
    days: normalizeDays(meta, interval, meta.default_lookback_days[interval] ?? 20),
  });
  return [pick(first, "5m"), pick(first, "1h"), pick(other, "5m"), pick(other, "1h"),
    pick(first, "15m"), pick(other, "15m"), pick(first, "4h"), pick(other, "4h")].map(defaultCell);
}

/** What can be opened as a window from the start screen and the layout bar. */
const WINDOWS = [["candles", "Chart"], ["footprint", "Footprint"], ["liveheat", "Heatmap"], ["livescreen", "Order book"], ["tape", "Trades"]] as const;

/** The Chart tab: up to eight charts that can be moved and resized freely (D-097, D-130). */
export function ChartTab({ meta, zone, visible, demo = null, tourView = null, execution, onDemo, initialSymbol, onCharted, pick = null }: Props) {
  const defaults = useMemo(() => defaultCells(meta, initialSymbol ?? defaultSymbol(meta)), [meta, initialSymbol]);
  const [ws, setWs] = useState<Workspace>(() => loadWorkspace(defaults));
  const open = [...ws.tiles, ...ws.floats].map((t) => t.cell).sort((a, b) => a - b), multi = open.length > 1;
  /** The chart tabs (D-173); the one on screen is `ws`. */
  const [tabs, setTabs] = useState<TabsState>(() => loadTabs(defaults));
  /** The chart that keyboard shortcuts act on: the last one clicked (D-108). */
  const [active, setActive] = useState(0);
  const [help, setHelp] = useState(false);
  const activeCell = ws.maximized ?? (open.includes(active) ? active : open[0] ?? 0);
  /** One drawing tool for every chart (D-121): picked on the floating bar, used in whichever candle chart is clicked. */
  const [tool, setTool] = useState<Tool>("none");
  const shownCells = ws.maximized !== null ? [ws.maximized] : open;
  const candleMarkets = shownCells.map((i) => ws.cells[i]!).filter(hasCandles).map((c) => c.selection.symbol);
  const anyCandles = candleMarkets.length > 0;
  const anyCandlesRef = useRef(anyCandles);
  anyCandlesRef.current = anyCandles;
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !typing(e)) { e.preventDefault(); setHelp((h) => !h); return; }
      if (e.key === "Escape") { setHelp(false); setTool("none"); selectDrawing(null); return; }
      if (!typing(e) && anyCandlesRef.current) {
        const k = e.key.toLowerCase(), chosen = selectedDrawing();
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === "z" || k === "y")) {
          e.preventDefault();
          if (k === "y" || e.shiftKey) redoDrawing(); else undoDrawing();
          return;
        }
        if ((e.key === "Delete" || e.key === "Backspace") && chosen && !chosen.drawing.locked) {
          e.preventDefault();
          removeDrawing(chosen.symbol, chosen.id);
          selectDrawing(null);
          return;
        }
      }
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey || !anyCandlesRef.current) return;
      // Tool keys work for every tool, also those hidden from the bar.
      const chosenKey = actionFor(e.key);
      const t = TOOLS.find((x) => x.id === chosenKey && x.id !== "none");
      if (!t) return;
      e.preventDefault();
      setTool((cur) => (cur === t.id ? "none" : t.id));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible]);
  useEffect(() => { if (!anyCandles) setTool("none"); }, [anyCandles]);
  // Picking up a tool, or leaving the tab, lets go of the selected drawing.
  useEffect(() => { if (tool !== "none" || !visible) selectDrawing(null); }, [tool, visible]);

  // "Remove drawings" on the bar acts on the market of the chart clicked last, if it shows candles.
  const activeSettings = ws.cells[activeCell]!;
  const drawMarket = hasCandles(activeSettings) ? activeSettings.selection.symbol : null;
  const [drawCount, setDrawCount] = useState(0);
  useEffect(() => {
    const count = () => setDrawCount(drawMarket ? drawingsFor(drawMarket).length : 0);
    count();
    return subscribeDrawings(count);
  }, [drawMarket]);
  const barHome = useCallback(() => {
    // Just inside the first chart's price area, below its toolbar, like a chart's own tool column.
    const r = (document.getElementById("chart") ?? document.getElementById("chart-grid"))?.getBoundingClientRect();
    return r?.width ? { x: Math.round(r.left + 6), y: Math.round(r.top + 30) } : { x: 82, y: 152 };
  }, []);

  useEffect(() => saveWorkspace(ws), [ws]);
  useEffect(() => saveTabs(tabs), [tabs]);

  // A saved market that no longer exists (delisted coin) falls back to the default market.
  useEffect(() => {
    if (meta.symbols.length < 3) return;   // the full market list has not loaded yet
    setWs((w) => {
      const known = new Set(meta.symbols.map((s) => s.symbol));
      if (w.cells.every((c) => known.has(c.selection.symbol))) return w;
      return { ...w, cells: w.cells.map((c, i) => (known.has(c.selection.symbol) ? c : { ...c, selection: defaults[i]!.selection })) };
    });
  }, [meta.symbols, defaults]);

  // An Academy demonstration plays in the first chart, shown alone so it is large enough.
  /** A demonstration or a market picked elsewhere needs a chart: on an empty screen it opens filling it. */
  const openFirst = (type: ChartType) => setWs((w) => (w.tiles.length || w.floats.length ? w : { ...w, layout: CUSTOM, maximized: null, tiles: tilesOf({ cell: 0 }),
    cells: w.cells.map((c, k) => (k === 0 ? { ...c, chartType: type } : c)) }));
  useEffect(() => {
    // A demonstration or a tour needs a chart to play in.
    if (demo || tourView) openFirst("candles");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo?.key, tourView?.key]);
  useEffect(() => {
    if (demo && (multi || ws.floats.length)) setWs((w) => ({ ...w, maximized: 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo?.key]);

  useEffect(() => {
    if (!tourView) return;
    const book = tourView.view === "orderbook-profile";
    const kind = tourView.view in TOUR_INDICATORS ? tourView.view as keyof typeof TOUR_INDICATORS : null;
    const type: ChartType = tourView.view in CHART_VIEWS ? tourView.view as ChartView : "candles";
    setWs((w) => ({
      ...w, maximized: w.tiles.length > 1 || w.floats.length ? 0 : w.maximized,
      cells: w.cells.map((c, k) => k !== 0 ? c : { ...c, chartType: type, ...(book ? { heatmap: "book" as const } : {}),
        ...(kind ? { selection: { ...c.selection, symbol: "BTC", source: sourceFor(meta, "BTC", c.selection.source), interval: TOUR_INDICATORS[kind] }, indicators: c.indicators.some((x) => x.kind === kind) ? c.indicators : [...c.indicators, newIndicator(kind, c.indicators)] } : {}) }),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourView?.key]);

  const updateCell = useCallback((i: number, patch: Partial<CellSettings>) => {
    setWs((w) => {
      const cells = w.cells.map((c, k) => (k === i ? { ...c, ...patch } : c));
      const symbol = patch.selection?.symbol;
      // Linked charts follow a market change (each keeps its own timeframe).
      if (w.link && symbol && symbol !== w.cells[i]!.selection.symbol) {
        for (let k = 0; k < cells.length; k++) {
          if (k === i) continue;
          const s = cells[k]!.selection;
          cells[k] = { ...cells[k]!, selection: { ...s, symbol, source: sourceFor(meta, symbol, s.source) } };
        }
      }
      return { ...w, cells };
    });
  }, [meta]);

  const charted = open.map((i) => ws.cells[i]!.selection.symbol).join();
  useEffect(() => { onCharted?.(charted ? charted.split(",") : []); }, [charted, onCharted]);
  useEffect(() => {
    if (pick) openFirst("candles");
    if (pick) updateCell(ws.maximized ?? 0, { selection: { ...ws.cells[ws.maximized ?? 0]!.selection, symbol: pick.symbol,
      source: sourceFor(meta, pick.symbol, ws.cells[ws.maximized ?? 0]!.selection.source) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick?.key]);

  /** A new floating window showing `type`, with the market of the chart in use (D-178). */
  const openWindow = (type: ChartType) => {
    const free = ws.cells.findIndex((_, i) => !open.includes(i)), from = ws.cells[activeCell]!;
    if (free < 0) return;
    setWs((w) => ({ ...w, layout: CUSTOM, maximized: null, floats: openFloat(w.floats, free), cells: w.cells.map((c, k) => (k === free ? { ...from, chartType: type } : c)) }));
    setActive(free);
  };
  const ratio = () => { const r = document.getElementById("chart-grid")?.getBoundingClientRect(); return r ? r.width / Math.max(1, r.height) : 2; };
  /** Puts a floating window into the tiled area, or takes a tiled one out. */
  const toggleFloat = (i: number) => setWs((w) => ({ ...w, layout: CUSTOM, maximized: null,
    ...(w.floats.some((f) => f.cell === i) ? dock(w.tiles, w.floats, i, ratio()) : undock(w.tiles, w.floats, i)) }));
  /** A new chart: the market of the chart in use on the next longer timeframe, with the same look. */
  const add = () => {
    const free = ws.cells.findIndex((_, i) => !open.includes(i)), from = ws.cells[activeCell]!;
    if (free < 0) return;
    if (!ws.tiles.length || ws.floats.length) { openWindow(from.chartType); return; }
    const at = meta.intervals.indexOf(from.selection.interval), interval = meta.intervals[Math.min(at + 1, meta.intervals.length - 1)] ?? from.selection.interval;
    const cell = { ...from, selection: { ...from.selection, interval, days: normalizeDays(meta, interval, meta.default_lookback_days[interval] ?? from.selection.days) } };
    setWs((w) => ({ ...w, layout: CUSTOM, maximized: null, tiles: addTile(w.tiles, activeCell, free, ratio()),
      cells: w.cells.map((c, k) => (k === free ? cell : c)) }));
    setActive(free);
  };
  /** Closes a chart. Chart 1 always exists (the Academy plays in it): if it is closed, the next chart becomes chart 1. */
  const close = (i: number) => setWs((w) => {
    let tiles = !w.tiles.some((t) => t.cell === i) ? w.tiles : w.tiles.length > 1 ? removeTile(w.tiles, i) : [], floats = w.floats.filter((f) => f.cell !== i), cells = w.cells;
    if (i === 0 && (tiles.length || floats.length)) {
      const next = Math.min(...[...tiles, ...floats].map((t) => t.cell)), renumber = (t: Float) => (t.cell === next ? { ...t, cell: 0 } : t);
      tiles = tiles.map(renumber); floats = floats.map(renumber);
      cells = cells.map((c, k) => (k === 0 ? w.cells[next]! : k === next ? w.cells[0]! : c));
    }
    return { ...w, layout: CUSTOM, tiles, floats, cells, maximized: null };
  });
  const show = (next: Switched) => { setTabs(next.state); setWs(next.ws); setTool("none"); selectDrawing(null); };
  const newTab = () => {
    const blank = cleanWorkspace(null, defaults);
    // A new tab is an empty screen; the first window opened on it starts from the chart in use.
    show(addTab(tabs, ws, { ...blank, layout: CUSTOM, tiles: [], floats: [], cells: blank.cells.map((c, k) => (k === 0 ? ws.cells[activeCell]! : c)) }));
  };
  const tabStrip = (
    <WorkspaceTabs state={tabs} onSwitch={(id) => show(switchTab(tabs, id, ws, defaults))} onAdd={newTab}
      onDuplicate={(id) => show(duplicateTab(tabs, id, ws, defaults))} onClose={(id) => show(closeTab(tabs, id, ws, defaults))}
      onReopen={() => show(reopenTab(tabs, ws, defaults))} onRename={(id, name) => setTabs(renameTab(tabs, id, name))}
      onMove={(id, to) => setTabs(moveTab(tabs, id, to))} />
  );
  // A chart is built anew when its tab changes, so nothing of one tab's chart stays on another's.
  const renderCell = (i: number) => (
    <IdPrefix.Provider key={`${tabs.active}:${i}`} value={cellPrefix(i)}>
      <ChartPanel active={i === activeCell} onActivate={() => setActive(i)} meta={meta} zone={zone} visible={visible} index={i} settings={ws.cells[i]!}
        onSettings={(patch) => updateCell(i, patch)}
        onLookAll={(look) => ws.cells.forEach((cell, k) => updateCell(k, { style: { ...cell.style, look } }))}
        demo={i === 0 ? demo : null} execution={execution} onDemo={i === 0 ? onDemo : undefined}
        multi={multi} maximized={ws.maximized === i} floating={ws.floats.some((f) => f.cell === i)} onFloat={() => toggleFloat(i)} tool={tool} onToolDone={() => setTool("none")}
        onMaximize={() => setWs((w) => ({ ...w, maximized: w.maximized === i ? null : i }))} onClose={() => close(i)} />
    </IdPrefix.Provider>
  );

  // In the Frame layout the layout row is one button in the top bar, so the charts get its height (D-172).
  useThemeVersion();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setSlot(document.getElementById("topbar-tools")); }, []);
  const framed = document.documentElement.dataset.layout === "frame" && !!slot;
  const layoutBar = (
      <div className="layout-bar" id="chart-layout-bar">
        {!framed && tabStrip}
        <span className="muted">Layout</span>
        <div className="layout-picker" id="chart-layout-picker" role="radiogroup" aria-label="Chart layout">
          {LAYOUT_PRESETS.map((p) => (
            <button key={p.id} type="button" id={`chart-layout-${p.id}`} role="radio" aria-checked={ws.layout === p.id}
              className={ws.layout === p.id ? "active" : ""} title={p.label}
              onClick={() => setWs((w) => ({ ...w, layout: p.id, tiles: tilesOf(p.tree), floats: [], maximized: null }))}>
              <LayoutIcon node={p.tree} />
            </button>
          ))}
        </div>
        <button type="button" id="chart-add" className="btn ghost" disabled={open.length >= MAX_CHARTS} onClick={add}
          title={open.length >= MAX_CHARTS ? `${MAX_CHARTS} charts are the most` : "Open another chart next to the one in use"}>+ Add chart</button>
        <select id="chart-open" className="btn ghost" aria-label="Open a floating window" value="" disabled={open.length >= MAX_CHARTS}
          onChange={(e) => { if (e.target.value) openWindow(e.target.value as ChartType); }}>
          <option value="">+ Window…</option>
          {WINDOWS.map(([type, label]) => <option key={type} value={type}>{label}</option>)}
        </select>
        {multi && (
          <label title="Changing the market in one chart changes it in all of them; each keeps its own timeframe">
            <input id="link-markets" type="checkbox" checked={ws.link} onChange={(e) => setWs((w) => ({ ...w, link: e.target.checked }))} />
            Same market in all charts
          </label>
        )}
        {ws.tiles.length > 1 && (
          <button type="button" id="chart-layout-reset" className="btn ghost" title="Share the space equally again"
            onClick={() => setWs((w) => ({ ...w, tiles: w.layout === CUSTOM ? evenTiles(reading(w.tiles).map((t) => t.cell)) : tilesOf(presetById(w.layout).tree) }))}>Equal sizes</button>
        )}
        <span className="grow" />
        <button type="button" id="shortcuts-help" className="btn ghost" aria-expanded={help} title="Keyboard shortcuts (?)"
          onClick={() => setHelp(!help)}>Shortcuts</button>
        <LearnLink lesson="chart-layouts" />
      </div>
  );

  return (
    <div className="chart-tab">
      {!framed ? layoutBar : visible && createPortal(<>
        {tabStrip}
        <Pop id="chart-layout-menu" panelId="chart-layout-panel" name="Chart layout" keep visible={visible} label="Layout"
          title="Arrange the charts, add one, and see the keyboard shortcuts">{layoutBar}</Pop>
      </>, slot)}
      {help && <ShortcutHelp intervals={meta.intervals} onClose={() => setHelp(false)} />}
      {visible && anyCandles && <DrawingOptions markets={candleMarkets} />}
      {/* The drawing bar sits beside the charts until it is dragged out (D-132). */}
      <div className="chart-main">
        {visible && anyCandles && (
          <DrawingBar tool={tool} onTool={setTool} market={drawMarket} drawCount={drawCount} home={barHome}
            onClear={() => { if (drawMarket) clearDrawings(drawMarket); }} />
        )}
        <div className="chart-grid" id="chart-grid" data-layout={ws.layout}>
          {/* With nothing docked the start screen shows, and floating windows lie on it. */}
          {ws.tiles.length === 0 && (
            <Stage id="chart-stage" zone={zone} visible={visible}>
              {WINDOWS.map(([type, label]) => <button key={type} type="button" className="btn" data-open={type} onClick={() => openWindow(type)}>+ {label}</button>)}
            </Stage>
          )}
          {open.length > 0 && <Tiles tiles={ws.tiles} floats={ws.floats} over={ws.tiles.length === 0} alone={ws.maximized} renderCell={renderCell}
            onTiles={(tiles, moved) => setWs((w) => ({ ...w, tiles, ...(moved ? { layout: CUSTOM } : {}) }))} onFloats={(floats) => setWs((w) => ({ ...w, floats }))} />}
        </div>
      </div>
    </div>
  );
}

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
        (document.getElementById(pid("interval-type")) as HTMLInputElement | null)?.focus();
      } else if (actionFor(k) === "symbol") {
        e.preventDefault();
        (document.getElementById(pid("symbol")) as HTMLInputElement | null)?.focus();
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

  return (
    <div className={`chart-cell${multi ? " framed" : ""}${multi && active ? " active" : ""}`} id={pid("chart-cell")} data-cell={index}
      onPointerDownCapture={onActivate}>
      <div className="toolbar chart-bar" data-grip={onClose ? "self" : undefined}>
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
        <Pop id={pid("settings")} panelId={pid("chart-settings")} name={`Settings of chart ${index + 1}`} keep visible={visible} title="Everything else this chart can do"
          label={<><span className="long">Settings</span><span className="short" aria-hidden="true">⋯</span></>}>
          <div className="pop-grid" ref={settingsSlot}>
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
          </div>
        </Pop>
        <LearnLink lesson={isFootprint ? "footprint-buttons" : chartType === "livescreen" ? "dom-buttons" : chartType === "liveheat" ? "heatmap-buttons" : chartType === "tape" ? "dom-buttons" : "chart-tour"} />
        {candles && !isFootprint && !demo && <button type="button" id={pid("replay")} className="bar-key bar-word" aria-pressed={replaying} title="Step through past candles as if live"
          onClick={() => { setReplaying(!replaying); setFrame(null); }}>Replay</button>}
        <span className="bar-status" ref={statusSlot}>
          {candles && liveCandles && <LiveBadge id={pid("live-badge")} feed={liveCandles} loaded={shown} />}
          {candles && <FreshnessBadge id={pid("freshness")} freshness={shown || freshness?.status === "no_data" ? freshness : null} unreachable={unreachable} zone={zone}
            detail={[shown?.continuity, quality && `Data check: ${quality.present_pct}% of expected bars present`,
              shown && `${shown.cache.days_from_cache} of ${shown.cache.days_total} days from this browser's saved copy`].filter(Boolean).join("\n")} />}
        </span>
        {onFloat && !maximized && (
          <button type="button" id={pid("dock")} className="bar-key" aria-pressed={!floating} aria-label={floating ? "Dock this window" : "Let this window float"}
            title={floating ? "Dock: give it its own place in the layout" : "Float: move it freely over the screen"} onClick={onFloat}>{floating ? "⊞" : "⧉"}</button>
        )}
        {(multi || floating) && (
          <button type="button" id={pid("maximize")} className="bar-key" aria-pressed={maximized} aria-label={maximized ? "Back to layout" : "Enlarge"}
            title={maximized ? "Back to the layout" : "Show this chart alone"} onClick={onMaximize}>{maximized ? "▣" : "□"}</button>
        )}
        {onClose && !maximized && <button type="button" id={pid("close")} className="bar-key" aria-label={`Close chart ${index + 1}`} title="Close this window" onClick={onClose}>×</button>}
      </div>
      {chartType === "liveheat" && (
        <Guard label="This chart" resetKey={`${selection.symbol}:${selection.interval}:${chartType}`}><LiveHeatmapPanel symbol={meta.symbols.find((s) => s.symbol === selection.symbol)} zone={zone} visible={visible}
          settings={live} onSettings={(next) => onSettings({ live: next })} slots={slots} /></Guard>
      )}
      {chartType === "livescreen" && (
        <Guard label="This chart" resetKey={`${selection.symbol}:${selection.interval}:${chartType}`}><LiveScreenPanel symbol={symbolInfo} zone={zone} visible={visible} settings={screen}
          onSettings={(next) => onSettings({ screen: next })} slots={slots} /></Guard>
      )}
      {chartType === "tape" && (
        <Guard label="This chart" resetKey={`${selection.symbol}:${chartType}`}><TradeTapePanel symbol={symbolInfo} zone={zone} visible={visible} look={settings.tape ?? {}} onLook={(tape) => onSettings({ tape })} /></Guard>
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

function ShortcutHelp({ intervals, onClose }: { intervals: string[]; onClose: () => void }) {
  const rows: [string, string][] = [
    [`1 – ${intervals.filter((v) => NUMBERED.includes(v)).length}`, `Timeframe (${intervals.filter((v) => NUMBERED.includes(v)).join(", ")})`],
    ["/", "Search a market"],
    ...TOOLS.filter((t) => t.key).map((t): [string, string] => [t.key, t.id === "none" ? "Stop drawing; let go of the selected drawing" : t.name]),
    ["Del", "Delete the selected drawing"],
    ["Ctrl+Z / Ctrl+Y", "Undo or redo a change to the drawings"],
    ["F", "Fit: show every loaded candle"],
    ["?", "Show or hide this list"],
  ];
  return (
    <div className="shortcut-help" id="shortcut-help" role="dialog" aria-label="Keyboard shortcuts">
      <div className="alarm-head"><b>Keyboard shortcuts</b><button type="button" className="btn ghost" onClick={onClose}>×</button></div>
      <p className="muted small">They act on the chart you clicked last. Not while typing in a field.</p>
      <table><tbody>{rows.map(([k, v]) => <tr key={k}><td><kbd>{k}</kbd></td><td>{v}</td></tr>)}</tbody></table>
    </div>
  );
}
