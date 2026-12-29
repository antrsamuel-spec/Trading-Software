/** The Terminal tab (D-123): panels that can be moved and resized freely (D-130), each showing one function for one market. */
import { type ComponentType } from "react";

import { LearnLink } from "../academy/LearnLink";
import type { Meta } from "../api";
import { CUSTOM, LAYOUT_PRESETS, MAX_PANELS } from "../chart/layouts";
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
import { Alarms, ChartScreen, EconomicCalendar, Headlines, Help } from "./OtherScreens";
import { useTerminal, type ScreenProps } from "./parts";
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
import { addPanel, closePanel, deleteView, evenPanels, floatPanel, terminal, goBack, GROUP_NAMES, GROUPS, openBefore, openDesk, openView, patchTerminal, runIn, saveView, setActive, setGroup, setLayout, type Group } from "./store";

const SCREENS: Record<string, ComponentType<ScreenProps>> = {
  W: Watchlist, MOST: Movers, DES: Description, HP: PriceHistory, FUND: Funding, OI: OpenInterest, QR: TradeList,
  MAP: MarketMap, SECT: Sectors, COMP: Compare, CORR: Correlations, PERF: Performance, NITE: Nights, GAPS: Gaps, SEAS: SeasonsScreen, LEAD: Lead, LIKE: Like, PAIR: Pair, COT: CotScreen, SPOT: SpotScreen, LIQ: LiqScreen, MOOD: MoodScreen,
  ECON: World, COUN: CountryPage, ECST: UsFigures, GC: YieldCurves, WIRP: RatePath, FX: Currencies, ENRG: Energy, GLOB: WorldPage, SHIP: Shipping,
  OMON: OptionChain, OVME: Calculator, OVDV: VolSurface, GV: VolHistory, GEX: GammaLadder, GXM: GammaMatrix, GXF: GammaField, GRK: GreekMap, FLOW: OptionFlowScreen, RGM: GammaRegime, RISK: Risk,
  GP: ChartScreen, FPC: ChartScreen, HEAT: ChartScreen, MDM: ChartScreen,
  N: Headlines, TOP: Headlines, ECO: EconomicCalendar, ALRT: Alarms,
  EQS: Screener, NOTE: Notes, JRNL: Journal, SAVE: SaveAll, DATA: DataPage, HIST: OwnHistory,
};

interface Props { meta: Meta; zone: Zone; visible: boolean; onRun: (command: string) => void }

export function TerminalTab({ meta, zone, visible, onRun }: Props) {
  const s = useTerminal(), open = s.tiles.length + s.floats.length, most = open >= MAX_PANELS;
  const cell = (i: number) => <PanelBox key={i} i={i} meta={meta} zone={zone} visible={visible} onRun={onRun} />;
  return (
    <div className="chart-tab terminal" id="terminal">
      <div className="layout-bar" id="term-bar">
        <span className="muted">Panels</span>
        <div className="layout-picker" id="term-layout" role="radiogroup" aria-label="Panels">
          {LAYOUT_PRESETS.map((p) => (
            <button key={p.id} type="button" id={`term-layout-${p.id}`} role="radio" aria-checked={s.layout === p.id} className={s.layout === p.id ? "active" : ""}
              title={p.label.replace("chart", "panel")} onClick={() => setLayout(p.id)}><LayoutIcon node={p.tree} /></button>
          ))}
        </div>
        <button type="button" id="term-add" className="btn ghost" disabled={most} title={most ? `${MAX_PANELS} panels are the most` : "Open another panel next to the active one"}
          onClick={() => { const r = document.getElementById("term-grid")?.getBoundingClientRect(); addPanel(r ? r.width / Math.max(1, r.height) : 2); }}>+ Add panel</button>
        {s.tiles.length > 1 && <button type="button" id="term-even" className="btn ghost" title="Share the space equally again" onClick={evenPanels}>Equal sizes</button>}
        <label title="An arrangement of panels, markets and functions saved under a name">View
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
        {visible && <WorldClocks onOpen={() => onRun("GLOB")} />}
        <button type="button" className="btn ghost" id="term-help" onClick={() => onRun("HELP")}>All functions</button>
        <LearnLink lesson="terminal-commands" />
      </div>
      <div className="chart-grid" id="term-grid">
        {s.tiles.length === 0 && (
          <Stage id="term-stage" zone={zone} visible={visible}>
            <button type="button" className="btn" data-open="panel" disabled={most} onClick={() => addWindow("HELP")}>+ Panel</button>
            <button type="button" className="btn" data-open="chart" disabled={most} onClick={() => addWindow("GP")}>+ Chart</button>
            <button type="button" className="btn" data-open="four" onClick={() => setLayout("4")}>+ Four panels</button>
          </Stage>
        )}
        {open > 0 && <Tiles tiles={s.tiles} floats={s.floats} over={s.tiles.length === 0} alone={s.full ? s.active : null} renderCell={cell}
          onTiles={(tiles, moved) => patchTerminal({ tiles, ...(moved ? { layout: CUSTOM } : {}) })} onFloats={(floats) => patchTerminal({ floats })} />}
      </div>
    </div>
  );
}

/** A new window showing the function; on a screen with nothing open the first one is the active panel. */
function addWindow(fn: string): void {
  const s = terminal();
  if (s.tiles.length || s.floats.length) addPanel(2);
  runIn(terminal().active, { symbol: null, fn: FN(fn), arg: "" });
}

function PanelBox({ i, meta, zone, visible, onRun }: Props & { i: number }) {
  const s = useTerminal(), p = s.panels[i]!, fn = FN(p.fn), on = s.active === i;
  const symbol = meta.symbols.find((x) => x.symbol === p.symbol), Screen = SCREENS[p.fn];
  const props: ScreenProps = { i, page: p, meta, zone, visible, symbol };
  const floating = s.floats.some((f) => f.cell === i), several = s.tiles.length + s.floats.length > 1;
  const toggle = () => { const r = document.getElementById("term-grid")?.getBoundingClientRect(); floatPanel(i, r ? r.width / Math.max(1, r.height) : 2); };
  return (
    <section className={`term-panel${on ? " active" : ""}`} id={`term-panel-${i + 1}`} data-fn={p.fn} data-symbol={p.symbol} aria-label={`Panel ${i + 1}: ${fn.name}`}
      onPointerDownCapture={() => setActive(i)}>
      <header data-grip="">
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
        <button type="button" className="term-key" aria-label={s.full ? "Show all panels" : "Enlarge"} title={s.full ? "Show all panels" : "Show this panel alone"} aria-pressed={s.full}
          onClick={() => patchTerminal({ full: !s.full, active: i })}>{s.full ? "▣" : "□"}</button>
        {!s.full && <button type="button" className="term-key" data-dock="" aria-label={floating ? "Dock this window" : "Let this window float"} aria-pressed={!floating}
          title={floating ? "Dock: give it its own place in the layout" : "Float: move it freely over the screen"} onClick={toggle}>{floating ? "⊞" : "⧉"}</button>}
        {!s.full && <button type="button" className="term-key" aria-label="Close this panel" title="Close this panel" onClick={() => closePanel(i)}>×</button>}
      </header>
      <div className="term-body" id={`term-body-${i}`}>
        <Guard label={`The panel "${fn.name}"`} resetKey={`${p.fn}:${p.symbol}`}>
          {p.fn === "HELP" ? <Help {...props} onRun={onRun} /> : Screen && <Screen key={p.fn} {...props} />}
        </Guard>
      </div>
    </section>
  );
}
