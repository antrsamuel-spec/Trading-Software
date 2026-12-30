/** PERF (D-145): how the markets of a list or a sector did over days, weeks and months, who is strong, and who is gaining. */
import { useEffect, useMemo, useRef, useState } from "react";

import { CLASSES } from "../assets";
import { CROWD, RotationChart } from "../components/RotationChart";
import { Spark } from "../components/Spark";
import { allMarkets } from "../live/allMarkets";
import { dailyStore } from "../live/dailyStore";
import { coinName } from "../tickers";
import { palette, rgba } from "../theme";
import { WindowTools } from "../components/WindowTools";
import type { Candle } from "./compare";
import { busiest, listFor, readyLists } from "./lists";
import { allLive } from "./MonitorScreens";
import { LiveState, pct, priceText, side, useFeed, useTerminal, type ScreenProps } from "./parts";
import { groupNamed, SECTORS, sectorName } from "./sectors";
import { pickSymbol, setPage } from "./store";
import { basket, movesOf, PERIODS, rotation, strength, type Moves } from "./strength";

const NAMES = ["24 hours", "7 days", "30 days", "90 days", "1 year"], MOST = 40, PER_SECTOR = 8;
type By = "strength" | "high" | "usual" | number;
interface Row { id: string; name: string; symbol: string | null; daily: Candle[]; price: number; moves: Moves }

export function Performance({ i, page, meta, visible }: ScreenProps) {
  const { lists } = useTerminal(), words = page.arg.trim().split(/\s+/).filter(Boolean), turning = words.some((w) => /^(ROTATION|ROT|TURN)$/i.test(w)), rest = words.filter((w) => !/^(ROTATION|ROT|TURN|TABLE)$/i.test(w));
  const bySector = rest.some((w) => /^SECTORS?$/i.test(w)), what = rest.filter((w) => !/^SECTORS?$/i.test(w)).join(" "), cls = bySector ? groupNamed(what) ?? "" : "";
  const list = listFor(what || (lists[0]?.name ?? ""), lists, meta, MOST), store = dailyStore();
  useFeed(visible ? allLive : null, `perf${visible}`, 700);
  useFeed(visible ? (fn) => store.subscribe(fn) : null, `perf-days${visible}`, 500);
  const [by, setBy] = useState<By>("strength"), [down, setDown] = useState(true), [chosen, setChosen] = useState<string | null>(null);
  const go = (name: string, rotate: boolean) => setPage(i, { arg: `${name}${rotate ? " ROTATION" : ""}`.trim() });

  // What each line stands for: one market, or the busiest markets of a sector together.
  const bySymbol = useMemo(() => new Map(meta.symbols.map((s) => [s.symbol, s])), [meta.symbols]);
  const plan = bySector ? SECTORS.filter((s) => !cls || s.cls === cls || s.id === cls).map((s) => ({ id: s.id, name: sectorName(s.id), parts: busiest(meta, s.id, PER_SECTOR) })).filter((s) => s.parts.length > 1)
    : list.coins.slice(0, MOST).flatMap((c) => { const s = bySymbol.get(c); return s?.binance_symbol ? [{ id: c, name: coinName(s), parts: [c] }] : []; });
  const names = [...new Set(plan.flatMap((p) => p.parts))].map((c) => bySymbol.get(c)?.binance_symbol).filter((b): b is string => !!b), key = visible ? [...names].sort().join() : "";
  const wish = useRef("");
  useEffect(() => { if (key !== wish.current) { wish.current = key; dailyStore().want(`perf${i}`, key ? key.split(",") : []); } }, [key, i]);
  useEffect(() => () => { wish.current = ""; dailyStore().want(`perf${i}`, []); }, [i]);

  const ready = names.filter((b) => store.get(b)).length, open = names.filter((b) => !store.get(b) && !store.failed.has(b)).length;
  // Baskets and turns are worked out again when candles arrive; prices move in between.
  const series = useMemo(() => new Map(plan.flatMap((p) => {
    const have = p.parts.map((c) => store.get(bySymbol.get(c)?.binance_symbol ?? "")).filter((x): x is Candle[] => !!x && x.length > 1);
    if (p.parts.length === 1) return have[0] ? [[p.id, have[0]] as const] : [];
    // A sector needs most of its markets; one that is very young would cut the history of all.
    const old = have.filter((c) => c.length >= Math.min(120, Math.max(...have.map((x) => x.length)) * 0.6));
    return have.length === p.parts.length || (!open && have.length > 1) ? [[p.id, basket(old.length > 1 ? old : have)] as const] : [];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [ready, open, plan.map((p) => p.id + p.parts.join()).join()]);
  const live = allMarkets().rows;
  const rows: Row[] = plan.flatMap((p) => {
    const daily = series.get(p.id);
    if (!daily) return [];
    const one = p.parts.length === 1 ? live.get(bySymbol.get(p.id)!.binance_symbol!) : undefined, last = daily[daily.length - 1]!;
    // The sector's own move of 24 hours: the average of its markets.
    const day = one ? one.change : (() => { const v = p.parts.flatMap((c) => live.get(bySymbol.get(c)!.binance_symbol!)?.change ?? []); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; })();
    const price = one?.price ?? last.close;
    return [{ id: p.id, name: p.name, symbol: p.parts.length === 1 ? p.id : null, daily, price, moves: movesOf(daily, price, day) }];
  });
  const place = strength(rows.map((r) => r.moves)), value = (k: number): number | null => { const m = rows[k]!.moves; return by === "strength" ? place[k]! : by === "high" ? m.fromHigh : by === "usual" ? m.usual : m.change[by]!; };
  const order = rows.map((_, k) => k).sort((a, b) => { const x = value(a), y = value(b); return x === null ? 1 : y === null ? -1 : down ? y - x : x - y; });
  const turns = useMemo(() => rotation([...series.values()]), [series]), ids = [...series.keys()], byId = new Map(rows.map((r) => [r.id, r]));
  const points = ids.flatMap((id, k) => (turns[k] && byId.has(id) ? [{ id, name: byId.get(id)!.name, ...(bySector ? { label: byId.get(id)!.name } : {}), way: turns[k]! }] : [])).sort((a, b) => Math.hypot(b.way[4]!.x, b.way[4]!.y) - Math.hypot(a.way[4]!.x, a.way[4]!.y));
  const pick = (id: string) => { if (bySector) go(id, turning); else { setChosen(id); pickSymbol(i, id); } };
  const head = (id: By, label: string, title: string) => (
    <th key={String(id)} title={title} aria-sort={by === id ? (down ? "descending" : "ascending") : undefined}>
      <button type="button" className="th-sort" data-sort={String(id)} onClick={() => { if (by === id) setDown(!down); else { setBy(id); setDown(true); } }}>{label}{by === id ? (down ? " ▾" : " ▴") : ""}</button></th>
  );
  const here = bySector ? `${what} SECTORS`.trim() : list.group ?? list.name;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!allMarkets().silent()} what="all markets" />
        {open > 0 && <span className="muted" data-open={open}>{ready} of {names.length} markets loaded{store.pausedUntil > Date.now() ? "; Binance asked for a pause of a minute" : ""}</span>}
      </>}>
        <div className="timeframes" role="group" aria-label="View">
          <button type="button" data-view="table" aria-pressed={!turning} onClick={() => go(here, false)}>Table</button>
          <button type="button" data-view="rotation" aria-pressed={turning} onClick={() => go(here, true)}>Who is gaining</button>
        </div>
        <label>Markets <select value={bySector ? `+${cls}` : list.group ? `#${list.group}` : list.name} aria-label="Which markets" onChange={(e) => { const v = e.target.value; go(v.startsWith("+") ? `${v.slice(1)} SECTORS`.trim() : v.replace(/^#/, ""), turning); }}>
          <optgroup label="Sectors side by side"><option value="+">All sectors</option>{CLASSES.filter((c) => c.id !== "MACRO").map((c) => <option key={c.id} value={`+${c.id}`}>Sectors: {c.name.toLowerCase()}</option>)}</optgroup>
          <optgroup label="Yours">{lists.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}</optgroup>
          {readyLists(meta).map((g) => <optgroup key={g.title} label={g.title}>{g.items.map((x) => <option key={x.id} value={`#${x.id}`}>{x.name}</option>)}</optgroup>)}
        </select></label>
      </WindowTools>
      <div className="term-scroll">
        {!turning && rows.length > 0 && (
          <table id={`perf-table-${i}`} className="term-table perf">
            <thead><tr><th>{bySector ? "Sector" : "Market"}</th>{!bySector && <><th className="wide name-col">Name</th><th>Last</th></>}{PERIODS.map((d, k) => head(k, NAMES[k]!, d === 1 ? "Change over the last 24 hours" : `Change since midnight UTC ${d} days ago`))}
              {head("high", "From the high", "Distance from the highest price of the last 365 days, or since the first day of trading")}{head("usual", "Usual day", "Typical size of a day's move over the last 30 finished days")}
              {head("strength", "Strength", "Place among the markets shown, 0 to 100, by moves over 7, 30 and 90 days measured in usual moves of each market")}<th>90 days</th></tr></thead>
            <tbody>{order.map((k) => { const r = rows[k]!, m = r.moves; return (
              <tr key={r.id} data-market={r.id} className={page.symbol === r.id ? "on" : ""} onClick={() => pick(r.id)}>
                <th scope="row" title={r.name}>{bySector ? r.name : r.id}</th>{!bySector && <><td className="wide name-col muted">{r.name === r.id ? "" : r.name}</td><td>{priceText(r.price, bySymbol.get(r.id))}</td></>}
                {m.change.map((c, n) => <td key={n} data-v={c === null ? "" : `${(c * 100).toFixed(4)}%`} className={side(c)} title={m.size[n] == null ? undefined : `${Math.abs(m.size[n]!).toFixed(1)} times its usual move over this time`}
                  style={m.size[n] == null ? undefined : { background: rgba(m.size[n]! > 0 ? palette.up : palette.down, 0.32 * Math.min(1, Math.abs(m.size[n]!) / 2.5)) }}>{c === null ? "–" : pct(c, 1)}</td>)}
                <td data-v={m.fromHigh ?? ""}>{m.fromHigh === null ? "–" : pct(m.fromHigh, 1)}</td><td data-v={m.usual ?? ""}>{m.usual === null ? "–" : `±${(m.usual * 100).toFixed(1)}%`}</td>
                <td data-v={place[k] ?? ""}>{place[k] == null ? "–" : <span className="strength"><i style={{ width: `${place[k]}%` }} /><b>{place[k]!.toFixed(0)}</b></span>}</td>
                <td><Spark values={r.daily.slice(-90).map((c) => c.close)} title={`${r.name}, the last 90 days`} /></td>
              </tr>); })}</tbody>
          </table>
        )}
        {turning && points.length > 2 && <RotationChart id={`perf-turn-${i}`} points={points} chosen={chosen ?? (points.some((p) => p.id === page.symbol) ? page.symbol : null)} onPick={pick} />}
        {turning && points.length <= 2 && !open && <p className="muted term-note">This view needs at least three markets with 80 days of history. Choose another list, or the table.</p>}
        {!rows.length && <p className="muted term-note">{plan.length || !what ? "Loading the daily candles…" : "Loading the markets…"}</p>}
        {rows.length > 0 && !turning && <p className="muted term-note">The colour shows how unusual a move is for that market: strong colour from 2.5 usual moves on. So 5 % in gold stands out more than 5 % in a small coin. Strength compares only the markets of this list. {bySector && `Each sector is the average of its ${PER_SECTOR} busiest markets, the same weight for each.`}</p>}
        {turning && points.length > 2 && <p className="muted term-note">To the right: ahead of the average of this list over 50 days, measured in usual moves. Up: that lead grew in the last 10 days. {points.length > CROWD ? "The short lines show the last 5 days; point at a market to see its way of the last 20." : "The line shows the way of the last 20 days, in steps of 5."} Markets often move clockwise, but not always, and the past way says nothing certain about the next step. {plan.length > points.length && `${plan.length - points.length} have less than 80 days of history and are left out.`}</p>}
      </div>
    </div>
  );
}
