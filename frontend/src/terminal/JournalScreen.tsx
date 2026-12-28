/** JRNL (D-157): your own trades, one line each, counted in R, and whether there are enough of them to say anything. */
import { useState, useSyncExternalStore } from "react";

import { formatFull } from "../format";
import { priceBoard } from "../live/prices";
import { download, fileName, toCsv } from "./export";
import { ENOUGH_TRADES, deleteTrade, groups, journalTable, judgement, keepTrade, numbers, resultR, subscribeTrades, trades, type Draft, type Trade } from "./journal";
import { LiveState, side, usePrices, type ScreenProps } from "./parts";
import { pickSymbol } from "./store";

interface Form { id: string | null; symbol: string | null; side: "long" | "short"; entry: string; stop: string; exit: string; opened: string; closed: string; setup: string; cost: string; risked: string; followed: boolean; note: string }
const EMPTY: Form = { id: null, symbol: null, side: "long", entry: "", stop: "", exit: "", opened: "", closed: "", setup: "", cost: "0.1", risked: "", followed: true, note: "" };
/** What is typed but not saved stays until the page closes: enlarging a panel must not lose it. */
const drafts = new Map<number, Form>();
const num = (s: string): number | null => (s.trim() === "" ? null : Number(s.trim().replace(",", ".")));
/** A time as a `datetime-local` box wants it: the clock of this computer. */
const local = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const r2 = (v: number | null) => (v === null ? "–" : `${v > 0 ? "+" : ""}${v.toFixed(2)} R`);

function toDraft(f: Form, symbol: string, now: number): Draft {
  const exit = num(f.exit);
  return { symbol: (f.symbol ?? symbol).trim().toUpperCase(), side: f.side, entry: num(f.entry) ?? NaN, stop: num(f.stop) ?? NaN, exit, opened: f.opened ? Date.parse(f.opened) : now,
    closed: exit === null ? null : f.closed ? Date.parse(f.closed) : null, setup: f.setup.trim().slice(0, 40), cost: num(f.cost) ?? 0, risked: num(f.risked), followed: f.followed, note: f.note.trim().slice(0, 500) };
}

/** The running total in R, trade by trade. */
function Curve({ list }: { list: Trade[] }) {
  const closed = list.filter((t) => t.exit !== null).sort((a, b) => (a.closed ?? a.opened) - (b.closed ?? b.opened));
  if (closed.length < 2) return null;
  let total = 0;
  const points = [0, ...closed.map((t) => (total += resultR(t)!))], high = Math.max(...points), low = Math.min(...points), span = high - low || 1;
  const y = (v: number) => 38 - ((v - low) / span) * 36;
  return (
    <figure className="journal-curve">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`Running total over ${closed.length} trades, now ${total.toFixed(1)} R`}>
        <line x1="0" x2="100" y1={y(0)} y2={y(0)} className="zero" />
        <polyline points={points.map((v, k) => `${(k / (points.length - 1)) * 100},${y(v)}`).join(" ")} />
      </svg>
      <figcaption className="muted">Running total, trade by trade: from 0 to {r2(total)}; highest {r2(high)}, lowest {r2(low)}.</figcaption>
    </figure>
  );
}

export function Journal({ i, page, meta, zone, visible }: ScreenProps) {
  const all = useSyncExternalStore(subscribeTrades, trades);
  const [form, keep] = useState<Form>(() => drafts.get(i) ?? EMPTY), [wrong, setWrong] = useState<string | null>(null), [every, setEvery] = useState(false);
  const set = (more: Partial<Form>) => { const next = { ...form, ...more }; drafts.set(i, next); keep(next); setWrong(null); };
  const info = (s: string) => meta.symbols.find((x) => x.symbol === s);
  const symbol = (form.symbol ?? page.symbol).toUpperCase(), open = all.filter((t) => t.exit === null);
  const live = [...new Set([symbol, ...open.map((t) => t.symbol)].map((s) => info(s)?.binance_symbol).filter((x): x is string => !!x))].slice(0, 40);
  usePrices(`terminal-jrnl${i}`, live, visible);
  const priceOf = (s: string) => { const b = info(s)?.binance_symbol; return b ? priceBoard().quotes.get(b)?.price ?? null : null; };
  const stats = numbers(all), said = stats ? judgement(stats) : null, preview = form.entry && form.stop && form.exit ? resultR(toDraft(form, page.symbol, Date.now())) : null;
  const clear = () => { drafts.delete(i); keep(EMPTY); setWrong(null); };
  const submit = () => { const problem = keepTrade(toDraft(form, page.symbol, Date.now()), form.id ?? undefined); if (problem) setWrong(problem); else clear(); };
  const edit = (t: Trade, closing = false) => {
    set({ id: t.id, symbol: t.symbol, side: t.side, entry: String(t.entry), stop: String(t.stop), exit: t.exit !== null ? String(t.exit) : closing ? String(priceOf(t.symbol) ?? "") : "", opened: local(t.opened),
      closed: t.closed !== null ? local(t.closed) : "", setup: t.setup, cost: String(t.cost), risked: t.risked === null ? "" : String(t.risked), followed: t.followed, note: t.note });
    document.getElementById(`jrnl-form-${i}`)?.scrollIntoView({ block: "nearest" });
  };
  const save = () => { const table = journalTable(all); download(fileName(["journal"], new Date(), "csv"), new Blob([toCsv([table], ["Your trade journal. R: multiples of the planned risk, after the costs you gave."])], { type: "text/csv" })); };
  const rows = every ? all : all.slice(0, 50);
  const box = (label: string, key: "entry" | "stop" | "exit" | "cost" | "risked", title: string, placeholder = "") => (
    <label title={title}>{label}<input id={`jrnl-${key}-${i}`} value={form[key]} size={9} inputMode="decimal" placeholder={placeholder} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );
  const tile = (label: string, value: string, hint: string, tone = "") => <div className="metric" title={hint}><dt>{label}</dt><dd className={tone}>{value}</dd></div>;
  const price = priceOf(symbol);

  return (
    <div className="term-screen term-scroll journal">
      <form id={`jrnl-form-${i}`} className="journal-form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label>Market<input id={`jrnl-symbol-${i}`} value={form.symbol ?? page.symbol} size={7} list={`jrnl-symbols-${i}`} onChange={(e) => set({ symbol: e.target.value.toUpperCase() })} /></label>
        <datalist id={`jrnl-symbols-${i}`}>{meta.symbols.map((s) => <option key={s.symbol} value={s.symbol} />)}</datalist>
        <label>Side<select id={`jrnl-side-${i}`} value={form.side} onChange={(e) => set({ side: e.target.value as Form["side"] })}><option value="long">long (bought)</option><option value="short">short (sold)</option></select></label>
        {box("Entry", "entry", "The price you got", price === null ? "" : String(price))}
        {box("Stop", "stop", "The price at which you planned to give up, fixed before the trade")}
        {box("Exit", "exit", "Empty while the trade is open")}
        <label title="Your computer's clock; empty means now">Opened<input id={`jrnl-opened-${i}`} type="datetime-local" value={form.opened} onChange={(e) => set({ opened: e.target.value })} /></label>
        <label title="Your computer's clock; empty means now">Closed<input id={`jrnl-closed-${i}`} type="datetime-local" value={form.closed} onChange={(e) => set({ closed: e.target.value })} /></label>
        <label title="A short name for the kind of trade, the same every time">Setup<input id={`jrnl-setup-${i}`} value={form.setup} size={14} list={`jrnl-setups-${i}`} maxLength={40} onChange={(e) => set({ setup: e.target.value })} /></label>
        <datalist id={`jrnl-setups-${i}`}>{[...new Set(all.map((t) => t.setup).filter(Boolean))].map((s) => <option key={s} value={s} />)}</datalist>
        {box("Costs %", "cost", "Fee and slippage of both orders together, as a share of the position")}
        {box("Money at risk", "risked", "Optional: what you lose if the stop is hit. Only then are money results shown")}
        <label className="check"><input id={`jrnl-followed-${i}`} type="checkbox" checked={form.followed} onChange={(e) => set({ followed: e.target.checked })} /> Rules followed</label>
        <label className="wide">Note<input id={`jrnl-note-${i}`} value={form.note} maxLength={500} placeholder="Why you took it, or which rule you broke" onChange={(e) => set({ note: e.target.value })} /></label>
        <span className="wide">
          <button type="submit" className="btn ghost" id={`jrnl-save-${i}`}>{form.id ? "Save changes" : "Add trade"}</button>
          {(form.id || form !== EMPTY) && <button type="button" className="btn ghost" onClick={clear}>Clear</button>}
          {preview !== null && Number.isFinite(preview) && <span className={side(preview)} id={`jrnl-preview-${i}`}>{r2(preview)} after costs</span>}
          {wrong && <span className="down" role="alert" id={`jrnl-wrong-${i}`}>{wrong}</span>}
        </span>
      </form>

      {!all.length && <p className="muted term-note">No trades yet. One line per trade: where you got in, where your stop was, where you got out. R is the result measured in what you risked: +2 R won twice the planned loss.</p>}
      {stats && said && <>
        <div id={`jrnl-verdict-${i}`} className={`verdict ${{ few: "", good: "good", open: "warn", bad: "bad" }[said.level]}`} data-level={said.level} data-count={stats.count}>{said.text}</div>
        <dl id={`jrnl-numbers-${i}`} className="metrics">
          {tile("Closed trades", String(stats.count), `Below ${ENOUGH_TRADES} the averages say nothing`)}
          {tile("Won", `${(stats.winShare * 100).toFixed(0)}%`, `${stats.wins} of ${stats.count}. On its own this says little: it depends on how far the target is`)}
          {tile("Average win", r2(stats.avgWin), "Of the winning trades")}
          {tile("Average loss", r2(stats.avgLoss === null ? null : -stats.avgLoss), "Of the losing trades")}
          {tile("Per trade", r2(stats.mean), stats.low === null ? "The average of all closed trades" : `The average. The true one can lie anywhere from ${r2(stats.low)} to ${r2(stats.high)}`, side(stats.mean))}
          {tile("Together", r2(stats.sum), "All results added", side(stats.sum))}
          {tile("Profit factor", stats.profitFactor === null ? "–" : stats.profitFactor.toFixed(2), "All wins divided by all losses")}
          {tile("Largest fall", r2(stats.fall ? -stats.fall : 0), "The deepest way down from a high of the running total")}
          {stats.money !== null && tile("Money", `${stats.money > 0 ? "+" : ""}${stats.money.toFixed(2)}`, "Only trades with a money amount at risk", side(stats.money))}
        </dl>
        <Curve list={all} />
      </>}

      {all.length > 0 && <>
        <div className="term-tools">
          <span className="muted">{all.length} {all.length === 1 ? "trade" : "trades"}{open.length ? `, ${open.length} open` : ""}</span>
          <button type="button" className="btn ghost" id={`jrnl-csv-${i}`} onClick={save}>Save as a table (CSV)</button>
          {open.length > 0 && <LiveState live={!priceBoard().silent()} what="prices from Binance" />}
        </div>
        <table className="term-table" id={`jrnl-trades-${i}`}>
          <thead><tr><th>Opened</th><th>Market</th><th>Side</th><th>Entry</th><th>Stop</th><th>Exit</th><th>Result</th><th className="left">Setup</th><th>Rules</th><th /></tr></thead>
          <tbody>{rows.map((t) => {
            const done = resultR(t), now = done === null ? priceOf(t.symbol) : null, running = now === null ? null : resultR({ ...t, exit: now });
            return (
              <tr key={t.id} data-trade={t.id}>
                <td title={t.note}>{formatFull(t.opened / 1000, zone).slice(0, 16)}</td>
                <td><button type="button" className="link" onClick={() => pickSymbol(i, t.symbol)}>{t.symbol}</button></td>
                <td>{t.side}</td><td>{t.entry}</td><td>{t.stop}</td><td>{t.exit ?? "open"}</td>
                <td className={side(done ?? running)} data-r={done === null ? "" : done.toFixed(3)}>{done === null ? (running === null ? "open" : `${r2(running)} now`) : r2(done)}</td>
                <td className="left">{t.setup}</td><td className={t.followed ? "" : "down"}>{t.followed ? "yes" : "broken"}</td>
                <td>{done === null && <button type="button" className="btn ghost" data-do="close" onClick={() => edit(t, true)}>Close</button>}
                  <button type="button" className="btn ghost" data-do="edit" onClick={() => edit(t)}>Edit</button>
                  <button type="button" className="term-x" aria-label="Delete this trade" onClick={() => { if (window.confirm("Delete this trade? It cannot be brought back. A journal without its losses tells you nothing.")) deleteTrade(t.id); }}>×</button></td>
              </tr>
            );
          })}</tbody>
        </table>
        {all.length > 50 && !every && <button type="button" className="btn ghost" onClick={() => setEvery(true)}>Show all {all.length}</button>}
      </>}

      {stats && stats.count >= 2 && <>
        <div className="journal-groups" id={`jrnl-groups-${i}`}>{groups(all, zone).map((g) => (
          <table key={g.name} className="term-table" data-group={g.name}>
            <thead><tr><th>{g.name}</th><th>Trades</th><th>Per trade</th><th>Won</th></tr></thead>
            <tbody>{g.rows.map((r) => <tr key={r.label} className={r.count < 10 ? "faint" : ""}><th scope="row">{r.label}</th><td>{r.count}</td><td className={side(r.mean)}>{r2(r.mean)}</td><td>{(r.winShare * 100).toFixed(0)}%</td></tr>)}</tbody>
          </table>
        ))}</div>
        <p className="muted term-note">Split one list in many ways and one group looks special by luck. Faint rows have fewer than 10 trades. A broken rule is a fact after one trade; a better weekday is not.</p>
      </>}
      <p className="muted term-note">The journal stays in this browser and is sent to nobody. Deleting the browser's data deletes it: SAVE keeps a copy as a file.</p>
    </div>
  );
}
