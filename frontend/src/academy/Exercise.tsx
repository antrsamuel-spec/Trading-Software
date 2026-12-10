/** A Python exercise inside a lesson (D-110): edit, run in the browser's Python lab, see what the checks say. */
import { useState, type KeyboardEvent } from "react";

import { labStarted, runExercise, type LabResult } from "./lab";
import { Markdown } from "./Markdown";
import type { Exercise } from "./parse";
import { recordExercise, useProgress } from "./progress";

export function ExerciseView({ exercise }: { exercise: Exercise }) {
  const progress = useProgress();
  const [code, setCode] = useState(exercise.starter);
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [result, setResult] = useState<LabResult | null>(null);
  const [tries, setTries] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const solved = !!progress.code[exercise.id];

  const run = async () => {
    setBusy(true);
    setStarting(!labStarted());
    setResult(null);
    const r = await runExercise(code, exercise.check);
    setBusy(false);
    setStarting(false);
    setResult(r);
    setTries((t) => t + 1);
    if (r.ok) recordExercise(exercise.id);
  };

  // Tab inserts four spaces (Python indentation) instead of leaving the editor; Ctrl/Cmd+Enter runs.
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); if (!busy) void run(); return; }
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget, start = el.selectionStart, end = el.selectionEnd;
    const next = code.slice(0, start) + "    " + code.slice(end);
    setCode(next);
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = start + 4; });
  };

  const rows = Math.min(24, Math.max(6, code.split("\n").length + 1));
  return (
    <section className={`ac-exercise${solved ? " solved" : ""}`} id={`ex-${exercise.id}`} data-exercise={exercise.id}>
      <header>
        <span className="ac-ex-tag">Python exercise</span>
        <b>{exercise.title}</b>
        {solved && <span className="ac-ex-done" title={`Solved ${progress.code[exercise.id]!.slice(0, 10)}`}>✓ solved</span>}
      </header>
      <Markdown text={exercise.text} />
      <textarea className="ac-code" spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={rows} value={code}
        aria-label={`Your code for: ${exercise.title}`} onChange={(e) => setCode(e.target.value)} onKeyDown={onKey} />
      <div className="ac-ex-actions">
        <button type="button" className="primary ac-ex-run" disabled={busy} onClick={() => void run()}>
          {busy ? (starting ? "Starting Python…" : "Running…") : "Run and check"}
        </button>
        <button type="button" className="btn ghost" disabled={busy} onClick={() => { setCode(exercise.starter); setResult(null); }}>Start again</button>
        <button type="button" className="btn ghost ac-ex-solution" disabled={tries === 0 && !solved}
          title={tries === 0 && !solved ? "Try it yourself first" : ""} onClick={() => setShowSolution((v) => !v)}>
          {showSolution ? "Hide solution" : "Show solution"}
        </button>
        <span className="muted small">Ctrl+Enter runs · runs in your browser · {starting ? "the first start takes a few seconds" : "stopped after 15 s"}</span>
      </div>
      {result && (
        <div className={`ac-ex-result ${result.ok ? "ok" : "bad"}`} role="status">
          <b>{result.ok ? "✓ " : "✗ "}{result.ok ? result.message : result.stage === "check" ? "Not yet: " + result.message : result.message}</b>
          {result.stdout && <pre className="ac-ex-out">{result.stdout.slice(0, 4000)}</pre>}
        </div>
      )}
      {showSolution && <pre className="ac-code solution">{exercise.solution}</pre>}
    </section>
  );
}
