/** EQS (D-128): every market that fits your conditions, live. */
import { useEffect, useMemo, useRef, useState } from "react";

import { compactUsd } from "../chart/liveHeatmap";
import { allMarkets, type MarketRow } from "../live/allMarkets";
import { dailyStore } from "../live/dailyStore";
import { coinName } from "../tickers";
import { WindowTools } from "../components/WindowTools";
import { allLive, marketsOf } from "./MonitorScreens";
import { NumberBox, trim } from "./optionParts";
import { LiveState, pct, priceText, side, Tick, useFeed, useTerminal, type ScreenProps } from "./parts";
import { dailyOf, EXAMPLES, FIELD, FIELDS, fits, MOST_CONDITIONS, parseScreen, writeScreen, type Condition, type Daily, type Field, type Screen } from "./screen";
import { ClassButtons, SectorMenu } from "./GroupPicker";
import { inGroup, sectorName, sectorOf, SECTORS } from "./sectors";
import { addList, deleteScreen, pickSymbol, saveScreen, setPage } from "./store";

const ROWS = 100;
const SHOWN = ["CHG", "VOL"];
/** A share that can only be above zero needs neither a sign nor a colour. */
const signedField = (f: Field) => f.unit === "percent" && f.id !== "VOLA" && f.id !== "RANGE";
const text = (f: Field, v: number | null): string => v === null ? "–" : f.unit === "percent" ? (signedField(f) ? pct(v / 100, f.id === "FUND" ? 4 : 1) : `${v.toFixed(0)}%`)
  : f.unit === "dollars" ? compactUsd(v) : v.toFixed(f.id === "RSI" ? 0 : 2);

export function Screener({ i, page, meta, visible }: ScreenProps) {
  const { screens, lists } = useTerminal(), { screen, wrong } = useMemo(() => parseScreen(page.arg), [page.arg]), store = dailyStore();
  useFeed(visible ? allLive : null, `eqs${visible}`, 500);
  useFeed(visible ? (fn) => store.subscribe(fn) : null, `eqs-days${visible}`, 400);
  const go = (s: Screen) => setPage(i, { arg: writeScreen(s) });
  const fields = [...new Set([...screen.conditions.map((c) => c.field), ...(screen.sort ? [screen.sort.by] : [])])].map((id) => FIELD(id)!);
  const deep = fields.some((f) => f.daily), all = allMarkets(), active = screen.conditions.length > 0 || screen.sector !== "";
  // The live conditions come first: candles are loaded only for markets that can still fit.
  const first = active ? marketsOf(meta).filter(({ s, r }) => inGroup(s, screen.sector) && screen.conditions.every((c) => { const f = FIELD(c.field)!; return f.daily || fits(c, f.get(r, null)); })) : [];
  const btc = "BTCUSDT", names = first.map((m) => m.s.binance_symbol!);
  const key = deep && visible ? [btc, ...[...first].sort((a, b) => b.r.volume - a.r.volume).map((m) => m.s.binance_symbol!).filter((b) => b !== btc)].join() : "";
  const wish = useRef("");
  useEffect(() => {
    // The order by volume changes all the time; only another set of markets is a new wish.
    const set = key.split(",").sort().join();
    if (set !== wish.current) { wish.current = set; dailyStore().want(`eqs${i}`, key ? key.split(",") : []); }
  }, [key, i]);
  useEffect(() => () => { wish.current = ""; dailyStore().want(`eqs${i}`, []); }, [i]);

  const known = useRef(new Map<string, { from: unknown; btc: unknown; daily: Daily | null }>());
  const base = store.get(btc);
  const daily = (b: string): Daily | null => {
    const c = store.get(b), h = known.current.get(b);
    if (!c || !base) return null;
    if (h && h.from === c && h.btc === base) return h.daily;
    const made = { from: c, btc: base, daily: dailyOf(c, base) };
    known.current.set(b, made);
    return made.daily;
  };
  const value = (f: Field, r: MarketRow, b: string) => f.get(r, f.daily ? daily(b) : null);
  const open = deep ? names.filter((b) => !store.get(b) && !store.failed.has(b)).length + (base ? 0 : 1) : 0, failed = deep ? names.filter((b) => store.failed.has(b)).length : 0;
  const rows = first.filter(({ s, r }) => screen.conditions.every((c) => fits(c, value(FIELD(c.field)!, r, s.binance_symbol!))));

  const sort = screen.sort ?? { by: "VOL", down: true }, by = FIELD(sort.by)!;
  // Numbers are live; places change every few seconds, so that a row can be read and clicked.
  const order = useRef<{ key: string; at: number; list: string[] }>({ key: "", at: 0, list: [] }), what = `${page.arg}:${rows.length}`, now = Date.now();
  if (order.current.key !== what || now - order.current.at > 3000) {
    const rank = (m: (typeof rows)[number]) => value(by, m.r, m.s.binance_symbol!);
    order.current = { key: what, at: now, list: [...rows].sort((a, b) => { const x = rank(a), y = rank(b); return x === null ? 1 : y === null ? -1 : sort.down ? y - x : x - y; }).map((m) => m.s.symbol) };
  }
  const found = new Map(rows.map((m) => [m.s.symbol, m])), listed = order.current.list.flatMap((x) => found.get(x) ?? []);
  const columns = [...SHOWN.map((id) => FIELD(id)!), ...fields.filter((f) => !SHOWN.includes(f.id) && f.id !== "PRICE")];
  const head = (f: Field) => (
    <th key={f.id} title={f.about} aria-sort={sort.by === f.id ? (sort.down ? "descending" : "ascending") : undefined}>
      <button type="button" className="th-sort" data-sort={f.id} onClick={() => go({ ...screen, sort: { by: f.id, down: sort.by === f.id ? !sort.down : true } })}>{f.label}{sort.by === f.id ? (sort.down ? " ▾" : " ▴") : ""}</button>
    </th>
  );
  const mine = screens.find((x) => x.arg === page.arg), many = !SECTORS.some((x) => x.id === screen.sector);
  const [made, setMade] = useState<string | null>(null);
  useEffect(() => setMade(null), [page.arg]);
  const toList = () => {
    const name = window.prompt(`Name for a watchlist with these ${Math.min(60, listed.length)} markets:`, mine?.name ?? "Screen");
    if (!name) return;
    const coins = listed.slice(0, 60).map((m) => m.s.symbol), have = lists.some((l) => l.name.toUpperCase() === name.trim().toUpperCase());
    const done = have ? null : addList(name, coins);
    setMade(done ? `Saved as the list "${done}". W ${done.toUpperCase()} opens it.` : have ? "A list with this name exists already. Choose another name." : "There is no room for more lists. Delete one in W first.");
  };
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!all.silent()} what="all markets" />
      </>}>
        <select value="" aria-label="Open a screen" id={`eqs-open-${i}`} onChange={(e) => setPage(i, { arg: e.target.value })}>
          <option value="" disabled>Open a screen…</option>
          {screens.length > 0 && <optgroup label="Yours">{screens.map((x) => <option key={x.name} value={x.arg}>{x.name}</option>)}</optgroup>}
          <optgroup label="Examples">{EXAMPLES.map((x) => <option key={x.name} value={x.arg}>{x.name}</option>)}</optgroup>
        </select>
        <ClassButtons value={screen.sector} onPick={(sector) => go({ ...screen, sector })} />
        <SectorMenu value={screen.sector} onPick={(sector) => go({ ...screen, sector })} />
        {active && (mine ? <button type="button" className="btn ghost" data-do="forget" onClick={() => deleteScreen(mine.name)}>Forget "{mine.name}"</button>
          : <button type="button" className="btn ghost" data-do="save" onClick={() => { const n = window.prompt("Name for this screen:", ""); if (n) saveScreen(n, page.arg); }}>Save this screen</button>)}
        {listed.length > 0 && !open && <button type="button" className="btn ghost" data-do="list" onClick={toList}>Make a watchlist</button>}
      </WindowTools>
      <div className="eqs-rows">
        {screen.conditions.map((c, n) => <Row key={n} c={c} onChange={(to) => go({ ...screen, conditions: screen.conditions.flatMap((x, k) => (k === n ? (to ? [to] : []) : [x])) })} />)}
        {screen.conditions.length < MOST_CONDITIONS && (
          <select value="" aria-label="Add a condition" data-do="add" onChange={(e) => { const f = FIELD(e.target.value)!; go({ ...screen, conditions: [...screen.conditions, { field: f.id, op: f.start[0], value: f.start[1] }] }); }}>
            <option value="" disabled>+ Add a condition</option>{FIELDS.map((f) => <option key={f.id} value={f.id} title={f.about}>{f.label}</option>)}
          </select>
        )}
      </div>
      {wrong.length > 0 && <div className="banner" role="alert">Not understood: {wrong.join(", ")}. A condition looks like RSI&lt;30 or VOL&gt;50M.</div>}
      {made && <p className="muted term-note" role="status">{made}</p>}
      <div className="term-scroll">
        {active && <p className="term-note eqs-count" role="status" data-open={open} data-found={rows.length}>
          <b>{rows.length}</b> {rows.length === 1 ? "market fits" : "markets fit"}{listed.length > ROWS && `, the first ${ROWS} are shown`}
          {open > 0 && <span className="muted"> · {open} still loading{store.pausedUntil > now ? " (Binance asked for a pause of a minute)" : ""}</span>}
          {failed > 0 && <span className="muted"> · {failed} could not be loaded and {failed === 1 ? "is" : "are"} left out</span>}
        </p>}
        {listed.length > 0 && (
          <table className="term-table eqs">
            <thead><tr><th>Market</th><th>Last</th>{columns.map(head)}{many && <th>Sector</th>}</tr></thead>
            <tbody>{listed.slice(0, ROWS).map(({ s, r }) => (
              <tr key={s.symbol} data-market={s.symbol} className={page.symbol === s.symbol ? "on" : ""} onClick={() => pickSymbol(i, s.symbol)}>
                <th scope="row" title={coinName(s)}>{s.symbol}</th><td><Tick value={r.price}>{priceText(r.price, s)}</Tick></td>
                {columns.map((f) => { const v = value(f, r, s.binance_symbol!); return <td key={f.id} data-field={f.id} data-v={v === null ? "" : f.unit === "percent" ? `${Number(v.toPrecision(6))}%` : Number(v.toPrecision(8))} className={signedField(f) ? side(v) : ""}>{text(f, v)}</td>; })}
                {many && <td>{sectorName(sectorOf(s))}</td>}
              </tr>
            ))}</tbody>
          </table>
        )}
        {active && !listed.length && !open && all.rows.size > 0 && <p className="muted term-note">No market fits all conditions. Loosen one of them.</p>}
        {!active && <>
          <p className="term-note">Add conditions, and the list shows every market that fits all of them. Or start with an example:</p>
          <ul className="term-menu eqs-examples">{EXAMPLES.map((x) => <li key={x.name}><button type="button" data-screen={x.arg} onClick={() => setPage(i, { arg: x.arg })}>{x.name} <kbd>{x.arg}</kbd></button></li>)}</ul>
        </>}
        <p className="muted term-note">A screen describes what has happened; it does not say what comes next. RSI, averages, volatility and the link to Bitcoin use finished days (UTC). Markets too young for a number are left out. Not trading advice.</p>
      </div>
    </div>
  );
}

function Row({ c, onChange }: { c: Condition; onChange: (c: Condition | null) => void }) {
  const f = FIELD(c.field)!, dollars = f.unit === "dollars";
  return (
    <div className="eqs-row" data-condition={c.field}>
      <select value={c.field} aria-label="What" title={f.about} onChange={(e) => { const to = FIELD(e.target.value)!; onChange({ field: to.id, op: to.start[0], value: to.start[1] }); }}>{FIELDS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
      <select value={c.op} aria-label="At least or at most" onChange={(e) => onChange({ ...c, op: e.target.value as Condition["op"] })}><option value=">">at least</option><option value="<">at most</option></select>
      <NumberBox value={trim(dollars ? c.value / 1e6 : c.value)} label={`${f.label}: value`} width={7} onValue={(v) => { if (v !== null) onChange({ ...c, value: dollars ? v * 1e6 : v }); }} />
      <span className="muted">{f.unit === "percent" ? "%" : dollars ? "million $" : f.unit === "price" ? "$" : ""}</span>
      <button type="button" className="term-x" aria-label={`Remove "${f.label}"`} onClick={() => onChange(null)}>×</button>
    </div>
  );
}
