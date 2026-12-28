/**
 * Price alarms in the top bar (D-108): a bell with the number of waiting alarms, the list, sound on or off, and a
 * notice when one goes off. It watches the live price of every market that has a waiting alarm.
 */
import { useEffect, useRef, useState } from "react";

import type { SymbolInfo } from "../api";
import { formatFull, pricePrecision, type Zone } from "../format";
import { alarmState, checkAlarms, chime, clearFired, removeAlarm, setSound, subscribeAlarms, type Alarm } from "../live/alarms";
import { priceBoard } from "../live/prices";
import type { Fired } from "../live/watch";
import { ConditionAlerts, useConditionAlerts } from "./ConditionAlerts";

export function useAlarms(): ReturnType<typeof alarmState> {
  const [, redraw] = useState(0);
  useEffect(() => subscribeAlarms(() => redraw((n) => n + 1)), []);
  return alarmState();
}

export function AlarmCenter({ symbols, zone, onPick }: { symbols: SymbolInfo[]; zone: Zone; onPick: (symbol: string) => void }) {
  const { alarms, sound } = useAlarms();
  const [open, setOpen] = useState(false);
  const [notices, setNotices] = useState<Alarm[]>([]);
  const [told, setTold] = useState<Fired[]>([]);
  const conditions = useConditionAlerts(symbols, (f) => setTold((n) => [...n, ...f].slice(-4)));
  const box = useRef<HTMLDivElement>(null);
  const info = (s: string) => symbols.find((x) => x.symbol === s);
  const fmt = (a: Alarm) => a.price.toFixed(pricePrecision(info(a.symbol)?.tick_size ?? 0.01));
  const waiting = alarms.filter((a) => a.fired === null);
  const armed = waiting.length + conditions.state.rules.filter((a) => (a.expires === null || a.expires > Date.now()) && !(a.repeat === "once" && a.memory.fired !== null)).length;
  const watchKey = [...new Set(waiting.map((a) => a.symbol))].sort().join();

  // Live prices of every market with a waiting alarm.
  useEffect(() => {
    const board = priceBoard();
    const markets = watchKey ? watchKey.split(",") : [];
    const bySymbol = new Map(markets.map((m) => [info(m)?.binance_symbol, m] as const).filter((x): x is [string, string] => !!x[0]));
    board.watch([...bySymbol.keys()], "alarms");
    const off = board.subscribe(() => {
      for (const [binance, market] of bySymbol) {
        const q = board.quotes.get(binance);
        if (!q) continue;
        const hit = checkAlarms(market, q.price);
        if (!hit.length) continue;
        setNotices((n) => [...n, ...hit].slice(-4));
        if (alarmState().sound) chime();
      }
    });
    return () => { off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchKey, symbols]);
  useEffect(() => () => priceBoard().stop("alarms"), []);

  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  return (
    <div className="alarm-center" ref={box}>
      <button type="button" id="alarm-bell" className={`btn ghost alarm-bell${armed ? " on" : ""}`} aria-expanded={open}
        title="Price alarms and condition alerts" onClick={() => setOpen(!open)}>
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a4.5 4.5 0 0 0-4.5 4.5v3L2 11.5h12L12.5 9V6A4.5 4.5 0 0 0 8 1.5ZM6.2 13a1.8 1.8 0 0 0 3.6 0" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        {armed > 0 && <span id="alarm-count">{armed}</span>}
      </button>
      {open && (
        <div className="alarm-panel" id="alarm-panel">
          <div className="alarm-head">
            <b>Price alarms</b>
            <label><input id="alarm-sound" type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sound</label>
          </div>
          {alarms.length === 0 && <p className="muted small">No alarms. Pick the bell on the drawing bar (or press A) and click a price.</p>}
          <ul>
            {alarms.map((a) => (
              <li key={a.id} data-alarm={a.id} className={a.fired ? "fired" : ""}>
                <button type="button" className="link" onClick={() => { onPick(a.symbol); setOpen(false); }}>{a.symbol}</button>
                <span>{a.above ? "rises to" : "falls to"} {fmt(a)}</span>
                <span className="muted small">{a.fired ? `reached ${formatFull(a.fired / 1000, zone)}` : "waiting"}</span>
                <button type="button" className="btn ghost" title="Remove" onClick={() => removeAlarm(a.id)}>×</button>
              </li>
            ))}
          </ul>
          {alarms.some((a) => a.fired) && <button type="button" className="btn ghost" id="alarm-clear" onClick={clearFired}>Remove reached alarms</button>}
          <p className="muted small">Alarms are checked only while this page is open. Not a trading signal.</p>
          <ConditionAlerts {...conditions} symbols={symbols} zone={zone} onPick={(s) => { onPick(s); setOpen(false); }} />
        </div>
      )}
      {notices.length + told.length > 0 && (
        <div className="alarm-toasts" role="status" id="alarm-toasts">
          {told.map((f) => (
            <div key={`${f.rule}-${f.time}`} className="alarm-toast">
              <b>{f.symbol}</b> {f.text}
              <button type="button" className="btn ghost" aria-label="Close" onClick={() => setTold((n) => n.filter((x) => x !== f))}>×</button>
            </div>
          ))}
          {notices.map((a) => (
            <div key={a.id} className="alarm-toast">
              <b>{a.symbol}</b> reached {fmt(a)}
              <button type="button" className="btn ghost" onClick={() => setNotices((n) => n.filter((x) => x.id !== a.id))}>×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
