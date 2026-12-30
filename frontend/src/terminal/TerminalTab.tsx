/**
 * The desktop (D-123, D-193): nothing but the background until a function is opened; then up to six windows that float,
 * overlap and can be dropped into set places, each showing one function for one market.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";

import type { DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import { CHART_VIEWS, TOUR_INDICATORS, type ChartView, type TourView } from "../academy/parse";
import type { ExecutionSettings, Meta } from "../api";
import type { Tool } from "../chart/drawTools";
import { showDrawBar } from "../chart/drawbar";
import { newIndicator } from "../chart/indicators";
import type { Look } from "../chart/look";
import { sourceFor } from "../components/DataSelector";
import { Guard } from "../components/Guard";
import { WindowContext } from "../components/WindowTools";
import { Grip, Tiles } from "../components/Tiles";
import { zoneSets } from "../chart/snap";
import { DeskBar } from "./DeskBar";
import type { Zone } from "../format";
import { coinName } from "../tickers";
import { GROUP_COLORS } from "../theme";
import { Compare, Correlations } from "./CompareScreens";
import { DataPage } from "./DataScreen";
import { CountryPage, Currencies, World } from "./EconomyScreens";
import { Energy } from "./EnergyScreen";
import { UsFigures } from "./FigureScreens";
import { RatePath, YieldCurves } from "./RatesScreens";
import { Calculator } from "./Calculator";
import { FN } from "./functions";
import { Stage } from "../components/Stage";
import { CvdScreen } from "./CvdScreen";
import { WindowFoot } from "./WindowFoot";
import { ToolScreen } from "./ToolScreen";
import { GammaField, GreekMap } from "./GammaField";
import { GammaRegime } from "./GammaRegime";
import { GammaLadder, GammaMatrix } from "./GammaScreens";
import { Description, Funding, Movers, OpenInterest, PriceHistory, TradeList, Watchlist } from "./MarketScreens";
import { MarketMap, Sectors } from "./MonitorScreens";
import { CotScreen } from "./CotScreen";
import { Lead, Like, Pair, SeasonsScreen } from "./EdgeScreens";
import { Gaps, Nights } from "./NightScreens";
import { Performance } from "./PerfScreen";
import { OptionFlowScreen } from "./OptionFlow";
import { OptionChain, VolHistory, VolSurface } from "./OptionScreens";
import { Alarms, changeChart, ChartScreen, chartSettings, EconomicCalendar, Headlines, Help } from "./OtherScreens";
import { DeskTools } from "./DeskTools";
import { useTerminal, type ChartHost, type ScreenProps } from "./parts";
import { Shipping } from "./ShippingScreen";
import { WorldPage } from "./WorldScreens";
import { OwnHistory } from "./HistoryScreen";
import { Notes } from "./NotesScreen";
import { Risk } from "./RiskScreen";
import { SaveAll, SaveMenu } from "./SaveParts";
import { Screener } from "./ScreenerScreen";
import { SpotScreen } from "./SpotScreen";
import { LiqScreen } from "./LiqScreen";
import { MoodScreen } from "./MoodScreen";
import { Journal } from "./JournalScreen";
import { CHART_FNS, closePanel, goBack, GROUP_NAMES, GROUPS, loadSymbol, MAIN, openCells, openDesktop, openWindow, patchTerminal, primaryChart, restorePanel, runIn, setActive, setChart, setGroup, terminal, type Group } from "./store";
import { swipeOf, turn, usePhone } from "./phone";

const SCREENS: Record<string, ComponentType<ScreenProps>> = {
  W: Watchlist, MOST: Movers, DES: Description, HP: PriceHistory, FUND: Funding, OI: OpenInterest, QR: TradeList,
  MAP: MarketMap, SECT: Sectors, COMP: Compare, CORR: Correlations, PERF: Performance, NITE: Nights, GAPS: Gaps, SEAS: SeasonsScreen, LEAD: Lead, LIKE: Like, PAIR: Pair, COT: CotScreen, SPOT: SpotScreen, LIQ: LiqScreen, MOOD: MoodScreen,
  ECON: World, COUN: CountryPage, ECST: UsFigures, GC: YieldCurves, WIRP: RatePath, FX: Currencies, ENRG: Energy, GLOB: WorldPage, SHIP: Shipping,
  OMON: OptionChain, OVME: Calculator, OVDV: VolSurface, GV: VolHistory, GEX: GammaLadder, GXM: GammaMatrix, GXF: GammaField, GRK: GreekMap, FLOW: OptionFlowScreen, RGM: GammaRegime, RISK: Risk,
  GP: ChartScreen, FPC: ChartScreen, HEAT: ChartScreen, MDM: ChartScreen, CVD: CvdScreen,
  N: Headlines, TOP: Headlines, ECO: EconomicCalendar, ALRT: Alarms,
  EQS: Screener, NOTE: Notes, JRNL: Journal, SAVE: SaveAll, DATA: DataPage, HIST: OwnHistory,
  NEWS: ToolScreen, SIG: ToolScreen, WHEN: ToolScreen, SCAN: ToolScreen, BLD: ToolScreen, BTST: ToolScreen, OPT: ToolScreen, ROB: ToolScreen, PORT: ToolScreen,
};

interface Props {
  meta: Meta;
  zone: Zone;
  visible: boolean;
  /** Runs a command in the window in front. */
  onRun: (command: string) => void;
  /** Academy demonstration (D-090): plays in the first chart window. */
  demo?: DemoRequest | null;
  /** A tour stop on the price chart: a chart window has to be there. Changes per stop. */
  tourChart?: string | null;
  /** Academy tour: what the first chart window has to show (D-103). */
  tourView?: { key: string; view: TourView } | null;
  execution?: ExecutionSettings;
  onDemo?: (key: string, result: DemoResult | "loading") => void;
  /** Markets of the chart windows, for the live prices in the top bar (D-107); null when other pages are open. */
  onCharted?: (symbols: string[] | null) => void;
  /** A market picked in the top bar or an alarm: shown in a chart. `key` changes per pick. */
  pick?: { symbol: string; key: number } | null;
}

/**
 * For scripts/ui_check.mjs, which would otherwise need many drags: one chart over the whole desktop ("1"), charts side
 * by side ("2v", "4", "6", opening what is missing), or every open window over the whole desktop ("top"); and what is open.
 */
const GRIDS = { top: [1, 1], "1": [1, 1], "2v": [2, 1], "4": [2, 2], "6": [3, 2] } as const;
function arrange(kind: keyof typeof GRIDS): void {
  const [cols, rows] = GRIDS[kind], cells = () => openCells(terminal()).sort((a, b) => a - b);
  if (kind === "1") {
    const keep = cells().find((i) => CHART_FNS.includes(terminal().panels[i]!.fn));
    if (keep !== undefined) cells().filter((i) => i !== keep).forEach(closePanel);
  }
  while (kind !== "top" && cells().length < cols * rows) {
    const made = openWindow("GP");
    if (made === null) break;
    // A new chart with the usual settings, not those of the chart in front.
    patchTerminal({ panels: terminal().panels.map((p, k) => (k === made ? { fn: p.fn, symbol: p.symbol, group: p.group, arg: "5M", back: [], forward: [] } : p)) });
  }
  const s = terminal();
  const floats = cells().map((cell, k) => ({ cell, x: (k % cols) / cols, y: (Math.floor(k / cols) % rows) / rows, w: 1 / cols, h: 1 / rows }));
  if (kind === "top" || kind === "1") floats.sort((a, b) => Number(a.cell === s.active) - Number(b.cell === s.active));
  patchTerminal({ full: false, floats });
}
Object.assign(globalThis, { __desk: { arrange, state: terminal } });

const isCandles = (meta: Meta, i: number) => { const p = terminal().panels[i]!; return CHART_FNS.includes(p.fn) && ["candles", "footprint"].includes(chartSettings(p, meta).chartType); };

/** The first chart window on Main, opened if there is none, shown alone so it is large enough. */
function chartWindow(): number {
  openDesktop(MAIN);
  let i = primaryChart(terminal()) ?? openWindow("GP");
  if (i === null) { i = terminal().active; runIn(i, { symbol: null, fn: FN("GP"), arg: "" }); }
  restorePanel(i);
  patchTerminal({ full: true });
  return i;
}

export function TerminalTab({ meta, zone, visible, onRun, demo = null, tourView = null, tourChart = null, execution, onDemo, onCharted, pick = null }: Props) {
  const s = useTerminal(), open = openCells(s), primary = primaryChart(s);
  /** One drawing tool for every chart (D-121): picked on the floating bar, used in whichever candle chart is clicked. */
  const [tool, setTool] = useState<Tool>("none");
  const [help, setHelp] = useState(false);
  // A phone shows one window at a time (brief item 31).
  const phone = usePhone(), order = [...open].sort((a, b) => a - b);
  const alone = phone && open.length ? (open.includes(s.active) ? s.active : order[0]!) : s.full ? s.active : null;
  const shown = alone === null ? open : open.filter((i) => i === alone);
  const touched = useRef<{ x: number; y: number } | null>(null);
  // A finger dragged sideways along a window's title or the switcher changes the window.
  const swipe = phone && open.length > 1 ? {
    onTouchStart: (e: React.TouchEvent) => { const t = e.touches[0]!; touched.current = (e.target as Element).closest(".term-panel > header, .phone-switch") ? { x: t.clientX, y: t.clientY } : null; },
    onTouchEnd: (e: React.TouchEvent) => { const from = touched.current, t = e.changedTouches[0]!; touched.current = null; const step = from ? swipeOf(t.clientX - from.x, t.clientY - from.y) : 0; if (step) setActive(turn(order, alone!, step)); },
  } : {};
  const candles = shown.filter((i) => isCandles(meta, i)), inFront = candles.includes(s.active);
  const drawFrom = inFront ? s.active : candles[0];
  const onlyCharts = open.every((i) => CHART_FNS.includes(s.panels[i]!.fn)), charted = open.map((i) => s.panels[i]!.symbol).join();
  useEffect(() => { onCharted?.(!onlyCharts ? null : charted ? charted.split(",") : []); }, [onlyCharts, charted, onCharted]);

  // A saved market that no longer exists (delisted coin) falls back to Bitcoin.
  useEffect(() => {
    if (meta.symbols.length < 3) return;   // the full market list has not loaded yet
    const known = new Set(meta.symbols.map((x) => x.symbol));
    if (terminal().panels.some((p) => !known.has(p.symbol))) patchTerminal({ panels: terminal().panels.map((p) => (known.has(p.symbol) ? p : { ...p, symbol: "BTC" })) });
  }, [meta.symbols]);

  useEffect(() => {
    if (demo || tourChart) chartWindow();
    if (tourChart?.endsWith("#draw-tools")) showDrawBar(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo?.key, tourChart]);
  useEffect(() => {
    if (!tourView) return;
    const i = chartWindow(), now = chartSettings(terminal().panels[i]!, meta);
    const book = tourView.view === "orderbook-profile";
    const kind = tourView.view in TOUR_INDICATORS ? tourView.view as keyof typeof TOUR_INDICATORS : null;
    const chartType = tourView.view in CHART_VIEWS ? tourView.view as ChartView : "candles";
    changeChart(i, meta, { chartType, ...(book ? { heatmap: "book" as const } : {}),
      ...(kind ? { selection: { ...now.selection, symbol: "BTC", source: sourceFor(meta, "BTC", now.selection.source), interval: TOUR_INDICATORS[kind] }, indicators: now.indicators.some((x) => x.kind === kind) ? now.indicators : [...now.indicators, newIndicator(kind, now.indicators)] } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourView?.key]);
  useEffect(() => {
    if (!pick) return;
    const t = terminal(), front = openCells(t).includes(t.active) && CHART_FNS.includes(t.panels[t.active]!.fn) ? t.active : primaryChart(t);
    if (front === null) { openWindow("GP", "", pick.symbol); return; }
    restorePanel(front);
    loadSymbol(front, pick.symbol);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick?.key]);

  const lookAll = useCallback((look: Look) => {
    for (const i of openCells(terminal())) {
      const p = terminal().panels[i]!;
      if (CHART_FNS.includes(p.fn)) { const c = chartSettings(p, meta); setChart(i, { ...c, style: { ...c.style, look } }); }
    }
  }, [meta]);
  const host = (i: number): ChartHost => ({ prefix: i === primary ? "" : `t${i + 1}-`, active: visible && inFront && s.active === i, tool, onToolDone: () => setTool("none"),
    demo: i === primary ? demo : null, onDemo: i === primary ? onDemo : undefined, execution, onLookAll: lookAll });
  // A window is built anew when the desktop changes, so nothing of one desktop's chart stays on another's.
  const cell = (i: number) => <PanelBox key={`${s.current}:${i}`} i={i} meta={meta} zone={zone} visible={visible} onRun={onRun} host={host(i)} />;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setSlot(document.getElementById("topbar-tools")); }, []);

  return (
    <div className="chart-tab terminal" id="terminal">
      {slot && visible && createPortal(<>
        <DeskBar meta={meta} />
        {candles.length > 0 && <button type="button" id="shortcuts-help" className="btn ghost" aria-expanded={help} title="Keyboard shortcuts (?)" onClick={() => setHelp(!help)}>Shortcuts</button>}
      </>, slot)}
      {/* The drawing bar is opened from the function bar and lies over the windows (D-193). */}
      <div className="chart-main">
      <DeskTools visible={visible} markets={candles.map((i) => s.panels[i]!.symbol)} market={drawFrom === undefined ? null : s.panels[drawFrom]!.symbol}
        chartInFront={inFront} intervals={meta.intervals}
        tool={tool} onTool={setTool} help={help} onHelp={setHelp} />
      <div className="chart-grid" id="term-grid" {...swipe}>
        <Stage id="term-stage" zone={zone} visible={visible} onGlobe={() => onRun("GLOB")} />
        {open.length > 0 && <Tiles tiles={[]} floats={s.floats} over alone={alone} renderCell={cell} zones={zoneSets(open.length)}
          onTiles={() => {}} onFloats={(floats) => patchTerminal({ floats })} />}
        {phone && order.length > 1 && (
          <nav className="phone-switch" id="phone-switch" aria-label="Windows">
            <button type="button" className="btn" aria-label="Window before" onClick={() => setActive(turn(order, alone!, -1))}>‹</button>
            <span aria-live="polite">{order.indexOf(alone!) + 1} of {order.length} · {s.panels[alone!]!.symbol} {s.panels[alone!]!.fn}</span>
            <button type="button" className="btn" aria-label="Next window" onClick={() => setActive(turn(order, alone!, 1))}>›</button>
          </nav>
        )}
      </div>
      </div>
    </div>
  );
}

function PanelBox({ i, meta, zone, visible, onRun, host }: Pick<Props, "meta" | "zone" | "visible" | "onRun"> & { i: number; host: ChartHost }) {
  const s = useTerminal(), p = s.panels[i]!, fn = FN(p.fn), on = s.active === i;
  const symbol = meta.symbols.find((x) => x.symbol === p.symbol), Screen = SCREENS[p.fn];
  const props: ScreenProps = { i, page: p, meta, zone, visible, symbol, host };
  const enlarge = () => patchTerminal({ full: !s.full, active: i });
  // The window's settings drawer and status line: the page puts its controls there.
  const [tools, setTools] = useState<HTMLElement | null>(null), [status, setStatus] = useState<HTMLElement | null>(null);
  const slots = useMemo(() => ({ tools, status }), [tools, status]);
  return (
    <section className={`term-panel${on ? " active" : ""}`} id={`term-panel-${i + 1}`} data-fn={p.fn} data-symbol={p.symbol} aria-label={`Panel ${i + 1}: ${fn.name}`}
      onPointerDownCapture={() => setActive(i)}>
      <header data-grip="" onDoubleClick={(e) => { if (!(e.target as Element).closest("button, select, input")) enlarge(); }}>
        {!s.full && <Grip name={`window ${i + 1}`} />}
        <b className="term-no">{i + 1}</b>
        <select className="term-group" aria-label="Colour group" title="Panels of one colour show the same market" value={p.group} onChange={(e) => setGroup(i, e.target.value as Group)}
          style={p.group === "none" ? undefined : { background: GROUP_COLORS[p.group], borderColor: GROUP_COLORS[p.group] }}>
          {GROUPS.map((g) => <option key={g} value={g}>{g === "none" ? "–" : g.toUpperCase()} {GROUP_NAMES[g]}</option>)}
        </select>
        {fn.market && <span className="term-market"><b>{p.symbol}</b> {symbol && coinName(symbol) !== p.symbol && <span className="muted">{coinName(symbol)}</span>}</span>}
        <span className="term-title"><kbd>{p.fn}</kbd> {fn.name}</span>
        <span className="grow" />
        <SaveMenu i={i} page={p} />
        <button type="button" className="term-key" aria-label="Back" title="Back (Backspace)" disabled={!p.back.length} onClick={() => goBack(i)}>‹</button>
        <button type="button" className="term-key" aria-label="Forward" title="Forward" disabled={!p.forward.length} onClick={() => goBack(i, true)}>›</button>
        <button type="button" className="term-key" aria-label="Help" title="What is this? (F1)" onClick={() => runIn(i, { symbol: null, fn: FN("HELP"), arg: p.fn === "HELP" ? "" : p.fn })}>?</button>
        <button type="button" className="term-key" data-full="" aria-label={s.full ? "Show all windows" : "Maximize"} title={s.full ? "Show all windows" : "Fill the desktop (or double-click the title bar)"} aria-pressed={s.full}
          onClick={enlarge}>{s.full ? "▣" : "□"}</button>
        <button type="button" className="term-key" aria-label="Close this panel" title="Close this panel" onClick={() => closePanel(i)}>×</button>
      </header>
      <WindowContext.Provider value={slots}>
      <div className="term-body" id={`term-body-${i}`}>
        <Guard label={`The panel "${fn.name}"`} resetKey={`${p.fn}:${p.symbol}`}>
          {p.fn === "HELP" ? <Help {...props} onRun={onRun} /> : Screen && <Screen key={p.fn} {...props} />}
        </Guard>
      </div>
      </WindowContext.Provider>
      <WindowFoot i={i} tools={tools} setTools={setTools} setStatus={setStatus} />
    </section>
  );
}
