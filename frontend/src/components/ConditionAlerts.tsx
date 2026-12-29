/** Condition alerts in the bell's panel (OBRIUM item 7, D-175): the rules, a form for a new one, and what has fired. */
import { LEVEL_LINES } from "../chart/keyLevels";
import { useEffect, useRef, useState } from "react";

import { api, type SymbolInfo } from "../api";
import { officialEvents } from "../calendar/events";
import { newIndicator } from "../chart/indicators";
import { formatFull, type Zone } from "../format";
import { chime, alarmState } from "../live/alarms";
import { candleFeed, INTERVAL_S } from "../live/candleFeed";
import { fresh, type Condition } from "../live/conditions";
import { derivFeed } from "../live/derivFeed";
import { liveFeed } from "../live/feed";
import { createSignals } from "../live/signals";
import { ALERT_INDICATORS, bookNear, cleanAlerts, describeAlert, KINDS, loadAlerts, MAX_ALERTS, needs, newCondition, pass, saveAlerts, type Alert, type AlertState, type Fired, type Sources } from "../live/watch";
import { newsFeed } from "../news/feed";

let source: string | null = null;
/** The same request a backtest makes, so the rules are computed on the same data. */
const strategySignals = createSignals(async (slug, symbol, interval) => {
  source ??= (await api.meta()).default_source;
  return (await api.signals({ symbol, interval, source, strategy: `builder:${slug}`, params: {} })).signals;
});

/** Watches the saved rules while the page is open. `onFired` shows the notices. */
export function useConditionAlerts(symbols: SymbolInfo[], onFired: (f: Fired[]) => void) {
  const [state, setState] = useState<AlertState>(loadAlerts);
  const now = useRef(state);
  now.current = state;
  const info = useRef(symbols);
  info.current = symbols;
  const fired = useRef(onFired);
  fired.current = onFired;
  const change = (next: AlertState) => { now.current = next; setState(next); saveAlerts(next); };

  // Only the feeds the rules need are opened, and they close again with the last rule that needed them.
  const wanted = JSON.stringify(state.rules.map((a) => [a.symbol, a.interval, needs(a)]));
  useEffect(() => {
    const off: (() => void)[] = [];
    for (const a of now.current.rules) {
      const sym = info.current.find((x) => x.symbol === a.symbol), want = needs(a);
      if (want.news) off.push(newsFeed().subscribe(() => {}));
      if (!sym?.binance_symbol) continue;
      if (want.bars) off.push(candleFeed(sym.binance_symbol, a.interval).subscribe(() => {}));
      if (want.market) off.push(liveFeed(sym.binance_symbol, sym.tick_size).subscribe(() => {}));
      if (want.deriv) off.push(derivFeed(sym.binance_symbol).subscribe(want.interest, want.delta));
    }
    return () => { for (const stop of off) stop(); };
  }, [wanted, symbols]);

  useEffect(() => {
    const events = officialEvents().map((e) => ({ id: e.id, time: e.t, title: e.title }));
    const sources = (a: Alert): Sources => {
      const sym = info.current.find((x) => x.symbol === a.symbol), want = needs(a), time = Date.now();
      const candles = want.bars && sym?.binance_symbol ? candleFeed(sym.binance_symbol, a.interval) : null;
      const market = want.market && sym?.binance_symbol ? liveFeed(sym.binance_symbol, sym.tick_size) : null;
      const live = market?.status.state === "live";
      const deriv = want.deriv && sym?.binance_symbol ? derivFeed(sym.binance_symbol) : null;
      return {
        now: time, events,
        funding: deriv?.live() ? deriv.funding : null,
        openInterest: deriv?.interestLive() ? deriv.openInterest : [],
        // Forced orders already seen are facts: they stay counted while the stream reconnects.
        liquidations: deriv?.liquidations ?? [],
        cumDelta: deriv?.cumDelta() ?? null,
        signals: a.conditions.flatMap((c) => (c.kind === "strategy" ? strategySignals.get(c.id, a.symbol, a.interval, time) : [])),
        // A feed that is not current counts as no data, never as the last data.
        bars: candles && candles.seeded && !candles.silent() ? [...candles.bars.values()] : [],
        trades: live ? market!.trades.slice(-2000) : [],
        book: live && market!.book.synced ? bookNear(market!.book.bids, market!.book.asks) : null,
        news: want.news ? newsFeed().items.slice(0, 100).map((n) => ({ id: n.id, time: n.time, title: n.title })) : [],
      };
    };
    const timer = window.setInterval(() => {
      if (!now.current.rules.length) return;
      const got = pass(now.current, sources, (s) => info.current.find((x) => x.symbol === s)?.tick_size ?? 0.01);
      if (got.state !== now.current) change(got.state);
      if (got.fired.length) { fired.current(got.fired); if (alarmState().sound) chime(); }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return {
    state,
    add: (a: Alert) => change({ ...now.current, rules: [...now.current.rules, a] }),
    remove: (id: string) => change({ ...now.current, rules: now.current.rules.filter((a) => a.id !== id) }),
    clearLog: () => change({ ...now.current, log: [] }),
  };
}

const cleanOne = (a: Alert) => cleanAlerts({ rules: [a] }).rules.length === 1;

const numberField = (label: string, value: number, set: (n: number) => void, step = "any") => (
  <label>{label}<input type="number" step={step} value={Number.isFinite(value) ? value : ""} onChange={(e) => set(e.target.value === "" ? NaN : Number(e.target.value))} /></label>
);
const direction = (value: "above" | "below", set: (d: "above" | "below") => void) => (
  <label>Goes<select value={value} onChange={(e) => set(e.target.value as "above" | "below")}><option value="above">above</option><option value="below">below</option></select></label>
);

function ConditionFields({ c, set }: { c: Condition; set: (c: Condition) => void }) {
  switch (c.kind) {
    case "price": return <>{direction(c.dir, (dir) => set({ ...c, dir }))}{numberField("Price", c.level, (level) => set({ ...c, level }))}</>;
    case "move": return <>{numberField("Change % (− for a fall)", c.pct, (pct) => set({ ...c, pct }))}{numberField("Within minutes", c.minutes, (minutes) => set({ ...c, minutes }), "1")}</>;
    case "indicator": return <>
      <label>Indicator<select value={c.config.kind} onChange={(e) => set({ ...c, line: 0, config: newIndicator(e.target.value as (typeof ALERT_INDICATORS)[number]["kind"], []) })}>
        {ALERT_INDICATORS.map((d) => <option key={d.kind} value={d.kind}>{d.label}</option>)}</select></label>
      {numberField("Length", c.config.params.length ?? NaN, (length) => set({ ...c, config: { ...c.config, params: { ...c.config.params, length } } }), "1")}
      {direction(c.dir, (dir) => set({ ...c, dir }))}{numberField("Value", c.level, (level) => set({ ...c, level }))}</>;
    case "volume": return <>{numberField("Times the usual", c.times, (times) => set({ ...c, times }))}{numberField("Usual = candles", c.bars, (bars) => set({ ...c, bars }), "1")}</>;
    case "cumdelta": return <>{direction(c.dir, (dir) => set({ ...c, dir }))}{numberField("Coins bought minus sold today", c.level, (level) => set({ ...c, level }))}</>;
    case "level": return <><label>Level<select id="alert-level-line" value={c.line} onChange={(e) => set({ ...c, line: e.target.value })}>{LEVEL_LINES.map((name) => <option key={name} value={name}>{name}</option>)}</select></label><p className="muted small">Uses the candles of the alert (the newest 200): pick a timeframe long enough to reach back to the level, or it stays unknown.</p></>;
    case "funding": return <>{direction(c.dir, (dir) => set({ ...c, dir }))}{numberField("Rate %", c.level, (level) => set({ ...c, level }))}</>;
    case "oi": return <>{numberField("Change % (− for a fall)", c.pct, (pct) => set({ ...c, pct }))}{numberField("Within minutes", c.minutes, (minutes) => set({ ...c, minutes }), "1")}</>;
    case "liquidations": return <>{numberField("At least $", c.minUsd, (minUsd) => set({ ...c, minUsd }))}{numberField("Within minutes", c.minutes, (minutes) => set({ ...c, minutes }), "1")}<p className="muted small">Counts only what Binance reports while this page is open.</p></>;
    case "trade": return numberField("At least $", c.minUsd, (minUsd) => set({ ...c, minUsd }));
    case "imbalance": return <>
      <label>Heavier side<select value={c.side} onChange={(e) => set({ ...c, side: e.target.value as "bids" | "asks" })}><option value="bids">bids</option><option value="asks">asks</option></select></label>
      {numberField("Times the other", c.ratio, (ratio) => set({ ...c, ratio }))}</>;
    case "news": return <label>Word<input type="text" maxLength={40} value={c.keyword} onChange={(e) => set({ ...c, keyword: e.target.value })} /></label>;
    case "event": return <>{numberField("Minutes before", c.minutes, (minutes) => set({ ...c, minutes }), "1")}<label>Title has (optional)<input type="text" maxLength={40} value={c.match ?? ""} onChange={(e) => set({ ...c, match: e.target.value })} /></label></>;
    case "strategy": return <StrategyFields c={c} set={set} />;
    default: return null;
  }
}

function StrategyFields({ c, set }: { c: Extract<Condition, { kind: "strategy" }>; set: (c: Condition) => void }) {
  const [list, setList] = useState<{ slug: string; name: string }[] | null>(null);
  useEffect(() => { api.builderList().then((r) => setList(r.strategies), () => setList([])); }, []);
  useEffect(() => { if (!c.id && list?.length) set({ ...c, id: list[0]!.slug }); });
  if (list && !list.length) return <p className="muted small">Save a strategy in the Builder first.</p>;
  return <>
    <label>Strategy<select data-strategy value={c.id} onChange={(e) => set({ ...c, id: e.target.value })}>{(list ?? []).map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
    <label>Entry<select value={c.side} onChange={(e) => set({ ...c, side: e.target.value as "long" | "short" })}><option value="long">long rule true</option><option value="short">short rule true</option></select></label>
    <p className="muted small">Your own rule, checked when a candle closes, with the backtest's data and calculation. Positions and daily limits are not considered.</p>
  </>;
}

const blank = (symbol: string): Omit<Alert, "id" | "memory" | "expires"> & { hours: number } => ({
  name: "", symbol, interval: "5m", conditions: [newCondition("indicator")], join: "and", repeat: "always", cooldownMs: 5 * 60_000, onClose: false, hours: 0,
});

interface Props extends ReturnType<typeof useConditionAlerts> { symbols: SymbolInfo[]; zone: Zone; onPick: (symbol: string) => void }

export function ConditionAlerts({ state, add, remove, clearLog, symbols, zone, onPick }: Props) {
  const crypto = symbols.filter((s) => s.binance_symbol);
  const [draft, setDraft] = useState<ReturnType<typeof blank> | null>(null);
  const [wrong, setWrong] = useState("");
  const patch = (p: Partial<ReturnType<typeof blank>>) => setDraft((d) => (d ? { ...d, ...p } : d));
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { hours, ...rest } = draft, created = Date.now();
    const a: Alert = { ...rest, id: created.toString(36), expires: hours > 0 ? created + hours * 3_600_000 : null, memory: fresh() };
    // The same rules that check a saved alert say whether this one can run.
    if (!cleanOne(a)) { setWrong("Fill in every field with a number above zero, or a word."); return; }
    add(a);
    setDraft(null);
    setWrong("");
  };

  return (
    <div id="condition-alerts">
      <div className="alarm-head"><b>Condition alerts</b>
        {!draft && <button type="button" className="btn ghost" id="alert-new" disabled={state.rules.length >= MAX_ALERTS || !crypto.length} onClick={() => setDraft(blank(crypto[0]!.symbol))}>New…</button>}
      </div>
      <ul className="alert-rules">
        {state.rules.map((a) => (
          <li key={a.id} data-alert={a.id}>
            <button type="button" className="link" onClick={() => onPick(a.symbol)}>{a.symbol}</button>
            <span>{a.interval} · {a.name || describeAlert(a)}{a.expires !== null && a.expires < Date.now() ? " (expired)" : a.repeat === "once" && a.memory.fired !== null ? " (done)" : ""}</span>
            <button type="button" className="btn ghost" title="Remove" onClick={() => remove(a.id)}>×</button>
          </li>
        ))}
      </ul>
      {draft && (
        <form id="alert-form" onSubmit={save}>
          <label>Market<select id="alert-market" value={draft.symbol} onChange={(e) => patch({ symbol: e.target.value })}>{crypto.map((s) => <option key={s.symbol} value={s.symbol}>{s.symbol}</option>)}</select></label>
          <label>Candles<select id="alert-interval" value={draft.interval} onChange={(e) => patch({ interval: e.target.value })}>{Object.keys(INTERVAL_S).map((i) => <option key={i} value={i}>{i}</option>)}</select></label>
          {draft.conditions.map((c, k) => {
            const set = (next: Condition) => patch({ conditions: draft.conditions.map((x, i) => (i === k ? next : x)) });
            return (
              <fieldset key={k}>
                <label>When<select data-kind={k} value={c.kind} onChange={(e) => set(newCondition(e.target.value as Condition["kind"]))}>{KINDS.map((x) => <option key={x.kind} value={x.kind}>{x.label}</option>)}</select></label>
                <ConditionFields c={c} set={set} />
                {draft.conditions.length > 1 && <button type="button" className="btn ghost" onClick={() => patch({ conditions: draft.conditions.filter((_, i) => i !== k) })}>Remove this condition</button>}
              </fieldset>
            );
          })}
          {draft.conditions.length < 3 && <button type="button" className="btn ghost" id="alert-more" onClick={() => patch({ conditions: [...draft.conditions, newCondition("price")] })}>Add a condition</button>}
          {draft.conditions.length > 1 && <label>Needs<select value={draft.join} onChange={(e) => patch({ join: e.target.value as "and" | "or" })}><option value="and">all of them</option><option value="or">any of them</option></select></label>}
          <label>Fires<select id="alert-repeat" value={draft.repeat} onChange={(e) => patch({ repeat: e.target.value as Alert["repeat"] })}><option value="once">once</option><option value="always">every time</option><option value="candle">once per candle</option></select></label>
          {numberField("Then quiet for minutes", draft.cooldownMs / 60_000, (m) => patch({ cooldownMs: m > 0 ? m * 60_000 : 0 }))}
          {numberField("Ends after hours (0: never)", draft.hours, (hours) => patch({ hours }))}
          <label><input type="checkbox" checked={draft.onClose} onChange={(e) => patch({ onClose: e.target.checked })} /> Only on candle close</label>
          <label>Name (optional)<input type="text" id="alert-name" maxLength={60} value={draft.name} onChange={(e) => patch({ name: e.target.value })} /></label>
          {wrong && <p className="down small" role="alert">{wrong}</p>}
          <div className="alarm-head"><button type="submit" className="btn" id="alert-save">Save alert</button><button type="button" className="btn ghost" onClick={() => { setDraft(null); setWrong(""); }}>Cancel</button></div>
        </form>
      )}
      {state.log.length > 0 && (<>
        <div className="alarm-head"><b>Fired</b><button type="button" className="btn ghost" onClick={clearLog}>Clear</button></div>
        <ul id="alert-log">
          {state.log.slice(0, 10).map((f, i) => <li key={`${f.time}-${i}`}><button type="button" className="link" onClick={() => onPick(f.symbol)}>{f.symbol}</button><span>{f.text} <small className="muted">{formatFull(f.time / 1000, zone)}{f.value !== null ? ` · price ${f.value}` : ""}</small></span></li>)}
        </ul>
      </>)}
      <p className="muted small">Checked only while this page is open. An alert never fires at the moment you create it. Not a trading signal.</p>
    </div>
  );
}
