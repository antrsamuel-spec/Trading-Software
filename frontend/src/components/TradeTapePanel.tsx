/** The trade-list window (W3, D-180): every trade as it happens, set up in boxes. View only. */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import type { SymbolInfo } from "../api";
import { compactUsd } from "../chart/liveHeatmap";
import type { Look } from "../chart/look";
import { forMarket, fromMarket, sideMark, tapeModel, tapeRows } from "../chart/tapeSettings";
import { formatClock, pricePrecision, type Zone } from "../format";
import { liveFeed, type LiveFeed } from "../live/feed";
import { flow } from "../live/tape";
import { palette, rgba, useThemeVersion } from "../theme";
import type { Slots } from "./LiveHeatmapPanel";
import { LookBoxes, type LookStart } from "./LookBoxes";

const REDRAW_MS = 150;

export function TradeTapePanel({ symbol, zone, visible, look, onLook, slots }: { symbol: SymbolInfo | undefined; zone: Zone; visible: boolean; look: Look; onLook: (look: Look) => void; /** Where its settings button goes: the window's settings (D-193). */ slots: Slots }) {
  const [feed, setFeed] = useState<LiveFeed | null>(null);
  const [, redraw] = useState(0);
  const [boxes, setBoxes] = useState<LookStart | null>(null);
  useThemeVersion();
  const binance = symbol?.binance_symbol ?? null, tick = symbol?.tick_size ?? 0.01;
  useEffect(() => {
    if (!binance || !visible) { setFeed(null); return; }
    const f = liveFeed(binance, tick);
    setFeed(f);
    void f.seedTrades();
    let last = 0;
    return f.subscribe(() => {
      const now = Date.now();
      if (now - last >= REDRAW_MS) { last = now; redraw((n) => n + 1); }
    });
  }, [binance, visible, tick]);

  const market = symbol?.symbol ?? "", mine = forMarket(look, market);
  const v = <T,>(key: string) => tapeModel.value(mine, key) as T;
  const newest = feed?.trades[feed.trades.length - 1], speed = feed && newest ? flow(feed.trades, newest.t, 10_000) : null;
  const rows = feed ? tapeRows(feed.trades, { min: v<number>("tape.min"), big: v<number>("tape.big"), merge: Number(v<string>("tape.merge")), most: v<number>("tape.most") }) : [];
  const precision = symbol ? pricePrecision(symbol.tick_size) : 2, up = v<string>("tape.up") || palette.up, down = v<string>("tape.down") || palette.down;
  const most = rows.reduce((m, r) => Math.max(m, r.usd), 0);
  const columns = ([["tape.time", "Time"], ["tape.price", "Price"], ["tape.size", "Size"], ["tape.value", "Value"], ["tape.count", "Trades"]] as const).filter(([k]) => v<boolean>(k));
  const cell = (key: string, r: (typeof rows)[number]) => key === "tape.time" ? formatClock(r.t / 1000, zone, true) : key === "tape.price" ? r.p.toFixed(precision)
    : key === "tape.size" ? Number(r.q.toPrecision(4)).toString() : key === "tape.value" ? compactUsd(r.usd) : String(r.count);

  return (
    <div className="tape" data-rows={rows.length} style={{ fontSize: v<number>("tape.font") }}
      onContextMenu={(e) => { e.preventDefault(); setBoxes({ section: null, x: e.clientX, y: e.clientY }); }}>
      {slots.settings && createPortal(<button type="button" className="btn tape-set" title="Which trades are shown and how. A right click on the list opens the same boxes."
        onClick={(e) => setBoxes({ section: null, x: e.clientX, y: e.clientY })}>Customise the trade list…</button>, slots.settings)}
      {v<boolean>("tape.speed") && speed && newest && <div className="tape-speed muted" title="Every trade in the 10 seconds up to the newest one, before any are hidden: how many a second, and the value bought and sold at the newest price.">
        {speed.perSecond.toFixed(1)} trades a second · bought {compactUsd(speed.buy * newest.p)} · sold {compactUsd(speed.sell * newest.p)} (10 s)</div>}
      {v<boolean>("tape.head") && <div className="tape-row tape-head">{columns.map(([k, label]) => <span key={k}>{label}</span>)}</div>}
      <div className="tape-list">
        {rows.map((r) => {
          const colour = r.sell ? down : up, fill = r.big && v<boolean>("tape.bigFill"), bar = v<boolean>("tape.bar") && most > 0 ? Math.round((r.usd / most) * 100) : 0;
          return (
            <div key={r.id} className="tape-row" data-side={r.sell ? "sell" : "buy"} style={{ height: v<number>("tape.row"), color: colour, fontWeight: r.big && v<boolean>("tape.bigBold") ? 700 : 400,
              background: fill ? rgba(colour, 0.22) : bar ? `linear-gradient(90deg, ${rgba(colour, 0.14)} ${bar}%, transparent ${bar}%)` : undefined }}>
              {columns.map(([k]) => <span key={k}>{k === "tape.price" && <i className="side-mark" aria-label={r.sell ? "Sold" : "Bought"}>{sideMark(r.sell)}</i>}{cell(k, r)}</span>)}
            </div>
          );
        })}
        {!rows.length && <p className="muted">{feed ? "Waiting for trades…" : "Not available for this market."}</p>}
      </div>
      {boxes && visible && <LookBoxes model={tapeModel} look={mine} title="Trade list" start={boxes} name={symbol?.symbol ?? ""} onClose={() => setBoxes(null)} onChange={(next) => onLook(fromMarket(next, market))}
        themeColor={(key) => (key === "tape.up" ? palette.up : palette.down)} />}
    </div>
  );
}
