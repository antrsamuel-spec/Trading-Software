/** Rule lock and trial counter on screen (D-134): one line where a rule is run, and the whole log in the Robustness window. */
import { useMemo, useState } from "react";

import { formatFull, ratio, type Zone } from "../format";
import { brokenAt, questions, requiredT, setTried, startQuestion, useQuestion, useTrialLog, type Kind } from "../trials";

/** Below the run button: where you stand before this run. */
export function TrialLine({ id }: { id: string }) {
  const q = useQuestion();
  return (
    <p id={id} className="muted small" title="Counted by the research log (Robustness window). Every different rule raises the bar for all results of this question.">
      {q.name}: {q.tried} different {q.tried === 1 ? "rule" : "rules"} tried so far. A result now needs |t| ≥ {requiredT(q.tried).toFixed(2)}.
    </p>
  );
}

/** Beside a result: its t-value against the bar, and what the lock says about it. */
export function ResultBar({ id, t, rule, dataEnd, zone }: { id: string; t: number | null; rule: string; dataEnd: string; zone: Zone }) {
  const q = useQuestion(), bar = requiredT(q.tried), lock = q.lock, early = !!lock && q.rows.slice(0, q.rows.indexOf(lock)).some((r) => r.rules.includes(rule)), newer = lock ? (Date.parse(dataEnd) - lock.at) / 86400e3 : 0;
  return (
    <div id={id} className="small" data-rule={rule}>
      {t === null ? <>No t-value: not enough trading days.</> : <>
        This result has t = <b>{ratio(t)}</b>; after {q.tried} different {q.tried === 1 ? "rule" : "rules"} it needs |t| ≥ <b>{bar.toFixed(2)}</b>:{" "}
        <b>{Math.abs(t) < bar ? "not proven" : t > 0 ? "passes" : "loses money beyond bad luck"}</b>.</>}
      {" "}<span className="muted">t is the yearly Sharpe ratio times the square root of the years tested. Rule {rule}.</span>
      {lock && (lock.rules.includes(rule)
        ? <div className="ok">The rule you locked on {formatFull(lock.at / 1000, zone)}. {newer > 0
            ? `The last ${newer.toFixed(1)} days of this data are newer than the lock: nobody could have fitted the rule to them.`
            : "All of this data is older than the lock."}{early && " You had already tested it before you locked it, so only data after the lock are new."}</div>
        : <div className="banner">Not the rule you locked on {formatFull(lock.at / 1000, zone)} ({lock.text}). It counts as another try.</div>)}
    </div>
  );
}

const WORDS: Record<Kind, string> = { question: "New question", lock: "Locked", signal: "Signal lab", backtest: "Backtest", optimize: "Optimize", portfolio: "Portfolio",
  ranking: "Ranking", carry: "Two legs", condition: "Condition", scan: "Many ideas", elsewhere: "Set by hand" };
const SHOWN = 200;

export function ResearchLog({ zone }: { zone: Zone }) {
  const log = useTrialLog(), q = useQuestion(), [name, setName] = useState(""), [all, setAll] = useState(false);
  const broken = useMemo(() => brokenAt(log), [log]), count = useMemo(() => questions(log).length, [log]);
  const rows = (all ? log : q.rows).slice(-SHOWN).reverse(), last = log[log.length - 1];
  return (
    <section id="research-log" className="results">
      <h3 className="results-title">Research log</h3>
      <p className="small">
        <b>{q.name}</b>{q.started !== null && <> (since {formatFull(q.started / 1000, zone)})</>}: <b id="log-tried">{q.tried}</b> different {q.tried === 1 ? "rule" : "rules"} tried.
        A result needs |t| ≥ <b id="log-required">{requiredT(q.tried).toFixed(2)}</b>.
      </p>
      <div className="param-row">
        <label title="Include versions you tried on paper or in other programs. The log keeps the correction.">Rules tried, with those outside this app
          <TriedInput id="log-total" /></label>
        <label title="One question is one idea. The old question stays in the log.">New question
          <input id="log-question" value={name} size={22} maxLength={80} placeholder="for example: trend on ETH" onChange={(e) => setName(e.target.value)} /></label>
        <button id="log-start" type="button" onClick={() => { startQuestion(name); setName(""); }}>Start it</button>
        {count > 1 && <label className="check"><input id="log-all" type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> All {count} questions</label>}
      </div>
      {broken !== null
        ? <div id="log-state" className="banner" role="alert">Row {broken + 1} does not fit the row before it: the log was changed outside the app. The count may be too low.</div>
        : last && <p id="log-state" className="muted small">The log is intact. Newest fingerprint: <code>{last.hash.slice(0, 24)}</code>. Send it to someone, and you can show later that nothing before it was changed.</p>}
      {rows.length > 0 && (
        <div className="table-wrap" style={{ maxHeight: 320 }}>
          <table id="log-table">
            <thead><tr><th>Time</th><th>Where</th><th>What</th><th>Rule</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.hash}><td>{formatFull(r.at / 1000, zone)}</td><td>{WORDS[r.kind]}</td><td>{r.text}</td>
                <td>{r.kind === "elsewhere" ? `${r.n}` : r.rules.length > 1 ? `${r.rules.length} rules` : r.rules[0] ?? ""}</td></tr>))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** The total as a number you can raise. Written to the log when you leave the box, not at every key. */
export function TriedInput({ id }: { id: string }) {
  const q = useQuestion(), [text, setText] = useState<string | null>(null);
  const done = () => { if (text !== null && text.trim() !== "") setTried(Number(text)); setText(null); };
  return <input id={id} value={text ?? String(q.tried)} size={5} inputMode="numeric" onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") done(); }} />;
}
