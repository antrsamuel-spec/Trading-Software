/**
 * Replay (brief item 19): pick a day, then step or play through its candles. The chart is handed only what had happened by
 * then. Practice orders fill at the next candle's open and are never written to the journal.
 */
import { useEffect, useRef, useState } from "react";

import { api, type Bar, type BarsResponse } from "../api";
import { secondsOf } from "../chart/intervals";
import { NO_PRACTICE, fill, order, replayPayload, startAt, type Practice } from "../chart/replay";
import { formatFull, type Zone } from "../format";
import { usePid } from "../ids";

const SPEEDS: [string, number][] = [["1 a second", 1000], ["2 a second", 500], ["5 a second", 200], ["10 a second", 100]];

export function ReplayBar({ base, selection, zone, onFrame, onClose }: { base: BarsResponse; selection: Parameters<typeof api.olderBars>[0]; zone: Zone; onFrame: (frame: BarsResponse | null) => void; onClose: () => void }) {
  const pid = usePid();
  const [date, setDate] = useState(() => new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10));
  const [run, setRun] = useState<{ bars: Bar[]; n: number } | null>(null), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(500);
  const [practice, setPractice] = useState<Practice>(NO_PRACTICE), [said, setSaid] = useState("");
  const state = useRef({ run, practice });
  state.current = { run, practice };
  const step = secondsOf(selection.interval) ?? 60;
  // The days fetched each side of the date: enough to have context behind and room ahead.
  const days = Math.max(2, Math.min(400, Math.ceil((step * 600) / 86_400)));

  const start = () => {
    const from = Math.floor(Date.parse(`${date}T00:00:00Z`) / 1000), now = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(from) || from >= now) { setSaid("Pick a day in the past."); return; }
    setSaid("Loading…"); setPlaying(false); setPractice(NO_PRACTICE);
    Promise.all([api.olderBars(selection, days, from), api.olderBars(selection, days, Math.min(now, from + days * 86_400))]).then(([before, after]) => {
      const bars = [...before.bars.filter((b) => b.time < from), ...after.bars.filter((b) => b.time >= from && b.time + step <= now)];
      if (!bars.some((b) => b.time >= from)) { setSaid("No candles for that day."); return; }
      setSaid(""); setRun({ bars, n: startAt(bars, from) });
    }).catch((e) => setSaid(e instanceof Error ? e.message : String(e)));
  };
  const forward = () => {
    const { run: r, practice: p } = state.current;
    if (!r || r.n >= r.bars.length) { setPlaying(false); setSaid(r ? "That is the last candle loaded. Start again from a later day." : ""); return; }
    setPractice(fill(p, r.bars[r.n]!));
    setRun({ bars: r.bars, n: r.n + 1 });
  };
  useEffect(() => {
    onFrame(run ? replayPayload(base, run.bars, run.n) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the chart follows the cursor, not the reloads behind it
  }, [run]);
  useEffect(() => () => onFrame(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(forward, speed);
    return () => window.clearInterval(timer);
  }, [playing, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  const last = run?.bars[run.n - 1];
  const total = practice.trades.reduce((a, t) => a + t.percent, 0);
  const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(2)}%`;
  return (
    <div className="replay-bar" id={pid("replay-bar")} data-shown={run?.n ?? 0} data-last={last?.time ?? ""}>
      <label title="Midnight UTC at the start of this day">From<input id={pid("replay-date")} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <button type="button" className="btn ghost" id={pid("replay-start")} onClick={start}>Start</button>
      {run && <>
        <button type="button" className="btn ghost" id={pid("replay-play")} aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
        <button type="button" className="btn ghost" id={pid("replay-step")} onClick={forward}>Next candle</button>
        <select id={pid("replay-speed")} aria-label="Speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{SPEEDS.map(([l, v]) => <option key={v} value={v}>{l}</option>)}</select>
        {last && <span className="muted">closed up to {formatFull(last.time + step, zone)}</span>}
        <span className="replay-practice">
          <button type="button" className="btn ghost" id={pid("replay-buy")} title="Filled at the next candle's open" onClick={() => setPractice(order(practice, "long"))}>Practice buy</button>
          <button type="button" className="btn ghost" id={pid("replay-sell")} title="Filled at the next candle's open" onClick={() => setPractice(order(practice, "short"))}>Practice sell</button>
          {practice.position && <button type="button" className="btn ghost" id={pid("replay-flat")} onClick={() => setPractice(order(practice, "close"))}>Close</button>}
          <span id={pid("replay-result")}>
            {practice.waiting ? "waiting for the next candle · " : ""}
            {practice.position && last ? `${practice.position.side} from ${practice.position.entry}, now ${signed((practice.position.side === "long" ? 1 : -1) * (last.close - practice.position.entry) / practice.position.entry * 100)} · ` : ""}
            {practice.trades.length} practice {practice.trades.length === 1 ? "trade" : "trades"}{practice.trades.length ? `, together ${signed(total)} before costs` : ""}
          </span>
        </span>
      </>}
      {said && <span role="status" className="muted">{said}</span>}
      <button type="button" className="btn ghost" id={pid("replay-end")} onClick={onClose}>Leave replay</button>
    </div>
  );
}
