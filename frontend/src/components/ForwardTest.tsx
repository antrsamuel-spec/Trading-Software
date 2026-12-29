/** Forward tests beside the backtest (brief item 13). */
import { useState } from "react";

import { api, type BacktestRequest, type BacktestResponse, type Meta } from "../api";
import { MOST_RUNS, chainOk, checkRun, compareRun, keepRuns, startRun, storedRuns, type Run, type Stats } from "../forwardRun";
import { formatFull, type Zone } from "../format";

const pct = (v: number | null) => (v === null ? "–" : `${v > 0 ? "+" : ""}${v.toFixed(3)}%`);
const share = (v: number | null) => (v === null ? "–" : `${(v * 100).toFixed(0)}%`);

export function ForwardTest({ meta, zone, result, body, words }: { meta: Meta; zone: Zone; result: BacktestResponse | null; body: BacktestRequest | null; words: string }) {
  const [runs, setRuns] = useState(storedRuns), [busy, setBusy] = useState<string | null>(null), [said, setSaid] = useState("");
  const point = (symbol: string) => meta.symbols.find((s) => s.symbol === symbol)?.point_value ?? 1;
  const save = (next: Run[]) => { setRuns(next); if (!keepRuns(next)) setSaid("The browser has no room to keep this."); };
  const start = () => {
    if (!result || !body) return;
    if (runs.length >= MOST_RUNS) { setSaid(`At most ${MOST_RUNS} forward tests. Delete one first.`); return; }
    const run = startRun(body, words, { trades: result.trades, point: point(result.symbol) }, Date.now());
    save([run, ...runs.filter((r) => r.id !== run.id)]);
    setSaid("Started. Only trades entered from now on count.");
  };
  const check = async (run: Run) => {
    setBusy(run.id); setSaid("");
    try {
      const passed = Math.ceil((Date.now() - run.at) / 86_400_000);
      const response = await api.backtest({ ...run.body, days: Math.min(2200, run.body.days + passed) });
      save(storedRuns().map((r) => (r.id === run.id ? checkRun(r, response.trades, point(r.body.symbol), Date.now()) : r)));
    } catch (e) { setSaid(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(null); }
  };
  if (!result && !runs.length) return null;
  const row = (name: string, a: Stats, b: Stats, get: (s: Stats) => string) => <tr><th scope="row">{name}</th><td>{get(a)}</td><td>{get(b)}</td></tr>;
  return (
    <section className="forward-tests" id="bt-forward">
      <h3>Forward tests</h3>
      <p className="muted small">Freeze the rule of a run and see how it does on candles that did not exist yet. Fills and costs are simulated as in the backtest, so slippage cannot be compared. Checked when you press the button, not in the background. The log is chained so that an edit shows; deleting the browser's data still deletes it.</p>
      {result && body && <button type="button" id="bt-forward-start" onClick={start}>Start a forward test of this run</button>}
      {said && <p role="status" id="bt-forward-said">{said}</p>}
      {runs.map((run) => {
        const c = compareRun(run);
        return (
          <article key={run.id} data-run={run.id} data-level={c.level}>
            <p><b>{run.words}</b> · frozen {formatFull(run.at / 1000, zone)} · {run.checked ? `checked ${formatFull(run.checked / 1000, zone)}` : "not checked yet"}</p>
            <p className={c.level === "drift" ? "warn-text" : ""}>{c.text}</p>
            {!chainOk(run) && <p className="warn-text" role="alert">The log has been edited since it was written.</p>}
            {run.changed > 0 && <p className="warn-text">{run.changed} logged {run.changed === 1 ? "trade comes" : "trades come"} out differently now (data was corrected, or the window moved). The log keeps what was first seen.</p>}
            <table><thead><tr><th /><th>Backtest</th><th>Forward</th></tr></thead><tbody>
              {row("Trades", run.found, c.forward, (s) => String(s.trades))}
              {row("Won", run.found, c.forward, (s) => share(s.win_rate))}
              {row("Average trade, after costs", run.found, c.forward, (s) => pct(s.mean))}
            </tbody></table>
            {run.log.length > 0 && <details><summary>Log, {run.log.length}</summary><table><thead><tr><th>Entry</th><th>Side</th><th>Price</th><th>Exit</th><th>Price</th><th>Why</th><th>Result</th></tr></thead><tbody>
              {run.log.map((e) => <tr key={e.hash}><td>{formatFull(Date.parse(e.entry_time) / 1000, zone)}</td><td>{e.direction}</td><td>{e.entry_price}</td><td>{formatFull(Date.parse(e.exit_time) / 1000, zone)}</td><td>{e.exit_price}</td><td>{e.reason}</td><td>{pct(e.percent)}</td></tr>)}
            </tbody></table></details>}
            <button type="button" data-do="check" disabled={busy !== null} onClick={() => void check(run)}>{busy === run.id ? "Checking…" : "Check now"}</button>
            <button type="button" data-do="delete" onClick={() => { if (window.confirm("Delete this forward test and its log? They cannot be brought back.")) save(runs.filter((r) => r.id !== run.id)); }}>Delete</button>
          </article>
        );
      })}
    </section>
  );
}
