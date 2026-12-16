/** The Terminal tab (D-123): up to four panels, each showing one function for one market. */
import { type ComponentType } from "react";

import { LearnLink } from "../academy/LearnLink";
import type { Meta } from "../api";
import { LAYOUT_PRESETS, presetById } from "../chart/layouts";
import { Guard } from "../components/Guard";
import { LayoutIcon } from "../components/LayoutIcon";
import { SplitView } from "../components/SplitView";
import type { Zone } from "../format";
import { DataCredit } from "../legal/Notices";
import { coinName } from "../tickers";
import { GROUP_COLORS } from "../theme";
import { Compare, Correlations } from "./CompareScreens";
import { CountryPage, Currencies, UsFigures, World, YieldCurves } from "./EconomyScreens";
import { Calculator } from "./Calculator";
import { FN } from "./functions";
import { Description, Funding, Movers, OpenInterest, PriceHistory, TradeList, Watchlist } from "./MarketScreens";
import { MarketMap, Sectors } from "./MonitorScreens";
import { OptionChain, VolHistory, VolSurface } from "./OptionScreens";
import { Alarms, ChartScreen, EconomicCalendar, Headlines, Help } from "./OtherScreens";
import { useTerminal, type ScreenProps } from "./parts";
import { Notes } from "./NotesScreen";
import { Risk } from "./RiskScreen";
import { SaveAll, SaveMenu } from "./SaveParts";
import { Screener } from "./ScreenerScreen";
import { deleteView, goBack, GROUP_NAMES, GROUPS, openView, patchTerminal, runIn, saveView, setActive, setGroup, setLayout, type Group } from "./store";

const SCREENS: Record<string, ComponentType<ScreenProps>> = {
  W: Watchlist, MOST: Movers, DES: Description, HP: PriceHistory, FUND: Funding, OI: OpenInterest, QR: TradeList,
  MAP: MarketMap, SECT: Sectors, COMP: Compare, CORR: Correlations,
  ECON: World, COUN: CountryPage, ECST: UsFigures, GC: YieldCurves, FX: Currencies,
  OMON: OptionChain, OVME: Calculator, OVDV: VolSurface, GV: VolHistory, RISK: Risk,
  GP: ChartScreen, FPC: ChartScreen, HEAT: ChartScreen, MDM: ChartScreen,
  N: Headlines, TOP: Headlines, ECO: EconomicCalendar, ALRT: Alarms,
  EQS: Screener, NOTE: Notes, SAVE: SaveAll,
};

interface Props { meta: Meta; zone: Zone; visible: boolean; onRun: (command: string) => void }

export function TerminalTab({ meta, zone, visible, onRun }: Props) {
  const s = useTerminal(), preset = presetById(s.layout);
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
        <label title="An arrangement of panels, markets and functions saved under a name">View
          <select id="term-view" value="" onChange={(e) => {
            const v = e.target.value;
            if (v === "save") { const name = window.prompt("Name for this view:", "My view"); if (name) saveView(name); }
            else if (v.startsWith("del:")) deleteView(v.slice(4));
            else openView(v.slice(5));
          }}>
            <option value="" disabled>Choose…</option>
            {s.views.map((v) => <option key={v.name} value={`open:${v.name}`}>{v.name}</option>)}
            <option value="save">Save this view…</option>
            {s.views.map((v) => <option key={`d${v.name}`} value={`del:${v.name}`}>Delete "{v.name}"</option>)}
          </select>
        </label>
        <span className="muted layout-hint">Panels of one colour show the same market.</span>
        <button type="button" className="btn ghost" id="term-help" onClick={() => onRun("HELP")}>All functions</button>
        <LearnLink lesson="terminal-commands" />
      </div>
      <div className="chart-grid" id="term-grid">
        {s.full ? cell(s.active) : <SplitView node={preset.tree} sizes={s.sizes} renderCell={cell}
          onSizes={(path, shares) => { const sizes = { ...s.sizes }; if (shares) sizes[path] = shares; else delete sizes[path]; patchTerminal({ sizes }); }} />}
      </div>
      <div className="footer"><DataCredit source="binance" id="term-credit" /><span className="muted">For looking only: no orders can be sent.</span></div>
    </div>
  );
}

function PanelBox({ i, meta, zone, visible, onRun }: Props & { i: number }) {
  const s = useTerminal(), p = s.panels[i]!, fn = FN(p.fn), on = s.active === i;
  const symbol = meta.symbols.find((x) => x.symbol === p.symbol), Screen = SCREENS[p.fn];
  const props: ScreenProps = { i, page: p, meta, zone, visible, symbol };
  return (
    <section className={`term-panel${on ? " active" : ""}`} id={`term-panel-${i + 1}`} data-fn={p.fn} data-symbol={p.symbol} aria-label={`Panel ${i + 1}: ${fn.name}`}
      onPointerDownCapture={() => setActive(i)}>
      <header>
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
      </header>
      <div className="term-body">
        <Guard label={`The panel "${fn.name}"`} resetKey={`${p.fn}:${p.symbol}`}>
          {p.fn === "HELP" ? <Help {...props} onRun={onRun} /> : Screen && <Screen key={p.fn} {...props} />}
        </Guard>
      </div>
    </section>
  );
}
