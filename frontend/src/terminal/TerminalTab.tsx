/**
 * The desktop (D-123, one for charts and tools): empty at first, then windows that float, overlap, dock into set areas,
 * shrink to the taskbar, each showing one function for one market.
 */
import { useCallback, useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";

import { LearnLink } from "../academy/LearnLink";
import type { DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import { CHART_VIEWS, TOUR_INDICATORS, type ChartView, type TourView } from "../academy/parse";
import type { ExecutionSettings, Meta } from "../api";
import type { Tool } from "../chart/drawTools";
import { newIndicator } from "../chart/indicators";
import type { Look } from "../chart/look";
import { sourceFor } from "../components/DataSelector";
import { WorkspaceTabs } from "../components/WorkspaceTabs";
import { useThemeVersion } from "../theme";
import { CUSTOM, LAYOUT_PRESETS } from "../chart/layouts";
import { Guard } from "../components/Guard";
import { LayoutIcon } from "../components/LayoutIcon";
import { Grip, Tiles } from "../components/Tiles";
import { WorldClocks } from "../components/WorldClocks";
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
import { DESKS } from "./desks";
import { FN } from "./functions";
import { Stage } from "../components/Stage";
import { CvdScreen } from "./CvdScreen";
import { ToolScreen } from "./ToolScreen";
import { Pop, SHOW } from "../components/Pop";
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
import { Launcher } from "./Launcher";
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
import { addSpace, CHART_FNS, closePanel, closeSpace, deleteView, duplicateSpace, evenPanels, floatPanel, goBack, GROUP_NAMES, GROUPS, loadSymbol, minimizePanel, moveSpace, openBefore, openCells, openDesk, openView, openWindow, patchTerminal, primaryChart, renameSpace, reopenSpace, restorePanel, runIn, saveView, setActive, setChart, setGroup, setLayout, switchSpace, terminal, type Group } from "./store";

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
  /** Opens a function in a window of its own. */
  onOpen: (command: string) => void;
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

/** What the start screen offers. */
const WINDOWS = [["candles", "GP", "Chart"], ["footprint", "FPC", "Footprint"], ["liveheat", "HEAT", "Heatmap"], ["livescreen", "MDM", "Order book"], ["tape", "GP", "Trades"]] as const;
const gridRatio = () => { const r = document.getElementById("term-grid")?.getBoundingClientRect(); return r ? r.width / Math.max(1, r.height) : 2; };
const isCandles = (meta: Meta, i: number) => { const p = terminal().panels[i]!; return CHART_FNS.includes(p.fn) && ["candles", "footprint"].includes(chartSettings(p, meta).chartType); };

/** The first chart window, opened if there is none, shown alone so it is large enough. */
function chartWindow(): number {
  let i = primaryChart(terminal());
  if (i === null) i = openWindow("GP", "", undefined);
  if (i === null) { i = terminal().active; runIn(i, { symbol: null, fn: FN("GP"), arg: "" }); }
  restorePanel(i, gridRatio());
  patchTerminal({ full: true });
  return i;
}

export function TerminalTab({ meta, zone, visible, onRun, onOpen, demo = null, tourView = null, tourChart = null, execution, onDemo, onCharted, pick = null }: Props) {
  const s = useTerminal(), open = openCells(s), away = new Set(s.min.map((m) => m.cell)), primary = primaryChart(s);
  /** One drawing tool for every chart (D-121): picked on the floating bar, used in whichever candle chart is clicked. */
  const [tool, setTool] = useState<Tool>("none");
  const [help, setHelp] = useState(false);
  const shown = (s.full ? [s.active] : open.filter((i) => !away.has(i))).filter((i) => open.includes(i));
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
    restorePanel(front, gridRatio());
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
  // A window is built anew when its desktop tab changes, so nothing of one tab's chart stays on another's.
  const cell = (i: number) => <PanelBox key={`${s.spaces.active}:${i}`} i={i} meta={meta} zone={zone} visible={visible && !away.has(i)} onRun={onRun} host={host(i)} />;

  /** A new window from the start screen. */
  const openKind = (type: string, fn: string) => {
    const i = openWindow(fn);
    if (i !== null && type === "tape") changeChart(i, meta, { chartType: "tape" });
  };

  const tabStrip = (
    <WorkspaceTabs state={s.spaces} onSwitch={(id) => { setTool("none"); switchSpace(id); }} onAdd={addSpace} onDuplicate={duplicateSpace} onClose={closeSpace}
      onReopen={reopenSpace} onRename={renameSpace} onMove={moveSpace} />
  );
  // In the Frame layout the layout row is one button in the top bar, so the desktop gets its height (D-172).
  useThemeVersion();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setSlot(document.getElementById("topbar-tools")); }, []);
  const framed = document.documentElement.dataset.layout === "frame" && !!slot;
  const bar = (
    <div className="layout-bar" id="term-bar">
      {!framed && <>{tabStrip}<Launcher visible={visible} onOpen={onOpen} /></>}
      <span className="muted">Layout</span>
      <div className="layout-picker" id="term-layout" role="radiogroup" aria-label="Window layout">
        {LAYOUT_PRESETS.map((p) => (
          <button key={p.id} type="button" id={`term-layout-${p.id}`} role="radio" aria-checked={s.layout === p.id} className={s.layout === p.id ? "active" : ""}
            title={p.label.replace("chart", "window")} onClick={() => setLayout(p.id)}><LayoutIcon node={p.tree} /></button>
        ))}
      </div>
      {s.tiles.length > 1 && <button type="button" id="term-even" className="btn ghost" title="Share the space equally again" onClick={evenPanels}>Equal sizes</button>}
      <label title="An arrangement of windows, markets and functions saved under a name">View
        <select id="term-view" value="" onChange={(e) => {
          const v = e.target.value;
          if (v === "save") { const name = window.prompt("Name for this view:", "My view"); if (name) saveView(name); }
          else if (v.startsWith("del:")) deleteView(v.slice(4));
          else if (v === "before") openBefore();
          else if (v.startsWith("desk:")) openDesk(v.slice(5));
          else openView(v.slice(5));
        }}>
          <option value="" disabled>Choose…</option>
          {s.views.length > 0 && <optgroup label="Your views">{s.views.map((v) => <option key={v.name} value={`open:${v.name}`}>{v.name}</option>)}</optgroup>}
          <optgroup label="Ready-made">{DESKS.map((d) => <option key={d.id} value={`desk:${d.id}`} title={d.about}>{d.name}</option>)}</optgroup>
          <optgroup label="This arrangement">
            <option value="save">Save this view…</option>
            {s.before && <option value="before">Back to the one before</option>}
            {s.views.map((v) => <option key={`d${v.name}`} value={`del:${v.name}`}>Delete "{v.name}"</option>)}
          </optgroup>
        </select>
      </label>
      <span className="grow" />
      {candles.length > 0 && <button type="button" id="shortcuts-help" className="btn ghost" aria-expanded={help} title="Keyboard shortcuts (?)" onClick={() => setHelp(!help)}>Shortcuts</button>}
      <button type="button" className="btn ghost" id="term-help" onClick={() => onRun("HELP")}>All functions</button>
      <LearnLink lesson="terminal-commands" />
    </div>
  );

  return (
    <div className="chart-tab terminal" id="terminal">
      {!framed ? bar : visible && createPortal(<>
        {tabStrip}
        <Launcher visible={visible} onOpen={onOpen} />
        <Pop id="desk-menu" panelId="desk-menu-panel" name="Desktop layout" keep visible={visible} label="Layout" title="Arrange the windows, saved views and help">{bar}</Pop>
      </>, slot)}
      {/* The drawing bar sits beside the windows until it is dragged out (D-132). */}
      <div className="chart-main">
      <DeskTools visible={visible} markets={candles.map((i) => s.panels[i]!.symbol)} market={drawFrom === undefined ? null : s.panels[drawFrom]!.symbol}
        chartInFront={inFront} beside={drawFrom === primary || drawFrom === undefined ? "chart" : `t${drawFrom + 1}-chart`} intervals={meta.intervals}
        tool={tool} onTool={setTool} help={help} onHelp={setHelp} />
      <div className="chart-grid" id="term-grid">
        {s.tiles.length === 0 && (
          <Stage id="term-stage" zone={zone} visible={visible}>
            {WINDOWS.map(([type, fn, label]) => <button key={type} type="button" className="btn" data-open={type} onClick={() => openKind(type, fn)}>+ {label}</button>)}
            <button type="button" className="btn" data-open="four" onClick={() => setLayout("4")}>+ Four windows</button>
            <button type="button" className="btn" data-open="all" onClick={() => document.getElementById("desk-launcher")?.dispatchEvent(new Event(SHOW))}>All features…</button>
          </Stage>
        )}
        {open.length > 0 && <Tiles tiles={s.tiles} floats={s.floats} over={s.tiles.length === 0} alone={s.full ? s.active : null} away={away} renderCell={cell}
          onTiles={(tiles, moved) => patchTerminal({ tiles, ...(moved ? { layout: CUSTOM } : {}) })} onFloats={(floats) => patchTerminal({ floats })} />}
      </div>
      </div>
      {open.length > 0 && (
        <div className="desk-taskbar" id="desk-taskbar" role="toolbar" aria-label="Open windows">
          {open.map((i) => {
            const p = s.panels[i]!, front = s.active === i && !away.has(i);
            return (
              <button key={i} type="button" data-window={i + 1} className={`${front ? "active" : ""}${away.has(i) ? " away" : ""}`} aria-pressed={front}
                title={away.has(i) ? "Put away: click to bring it back" : front ? "In front: click to put it away" : "Bring to the front"}
                onClick={() => { if (front) minimizePanel(i); else { restorePanel(i, gridRatio()); if (s.full) patchTerminal({ full: true }); } }}>
                <b>{i + 1}</b> {FN(p.fn).name}{FN(p.fn).market && <span className="muted"> {p.symbol}</span>}
              </button>
            );
          })}
          <span className="grow" />
          {visible && <WorldClocks onOpen={() => onRun("GLOB")} />}
        </div>
      )}
    </div>
  );
}

function PanelBox({ i, meta, zone, visible, onRun, host }: Pick<Props, "meta" | "zone" | "visible" | "onRun"> & { i: number; host: ChartHost }) {
  const s = useTerminal(), p = s.panels[i]!, fn = FN(p.fn), on = s.active === i;
  const symbol = meta.symbols.find((x) => x.symbol === p.symbol), Screen = SCREENS[p.fn];
  const props: ScreenProps = { i, page: p, meta, zone, visible, symbol, host };
  const floating = s.floats.some((f) => f.cell === i), several = s.tiles.length + s.floats.length > 1;
  const toggle = () => floatPanel(i, gridRatio());
  const enlarge = () => patchTerminal({ full: !s.full, active: i });
  return (
    <section className={`term-panel${on ? " active" : ""}`} id={`term-panel-${i + 1}`} data-fn={p.fn} data-symbol={p.symbol} aria-label={`Panel ${i + 1}: ${fn.name}`}
      onPointerDownCapture={() => setActive(i)}>
      <header data-grip="" onDoubleClick={(e) => { if (!(e.target as Element).closest("button, select, input")) enlarge(); }}>
        {(several || floating) && !s.full && <Grip name={`panel ${i + 1}`} />}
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
        <button type="button" className="term-key" data-min="" aria-label="Minimize" title="Put away into the taskbar" onClick={() => minimizePanel(i)}>–</button>
        <button type="button" className="term-key" data-full="" aria-label={s.full ? "Show all windows" : "Maximize"} title={s.full ? "Show all windows" : "Fill the desktop"} aria-pressed={s.full}
          onClick={enlarge}>{s.full ? "▣" : "□"}</button>
        {!s.full && <button type="button" className="term-key" data-dock="" aria-label={floating ? "Dock this window" : "Let this window float"} aria-pressed={!floating}
          title={floating ? "Dock: give it its own place in the layout" : "Float: move it freely over the screen"} onClick={toggle}>{floating ? "⊞" : "⧉"}</button>}
        <button type="button" className="term-key" aria-label="Close this panel" title="Close this panel" onClick={() => closePanel(i)}>×</button>
      </header>
      <div className="term-body" id={`term-body-${i}`}>
        <Guard label={`The panel "${fn.name}"`} resetKey={`${p.fn}:${p.symbol}`}>
          {p.fn === "HELP" ? <Help {...props} onRun={onRun} /> : Screen && <Screen key={p.fn} {...props} />}
        </Guard>
      </div>
    </section>
  );
}
