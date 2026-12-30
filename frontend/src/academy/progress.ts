/**
 * Academy progress (D-090): which lessons are done, quiz scores, where you stopped. Kept in
 * this browser only (localStorage); a private window simply starts fresh.
 */
import { useEffect, useState } from "react";

export interface Progress {
  done: Record<string, string>;                 // lesson id -> ISO time completed
  quiz: Record<string, { correct: number; total: number }>;
  step: Record<string, number>;                 // lesson id -> last step viewed
  exam: Record<string, { best: number; total: number; passed: boolean }>; // track id -> final test
  last: string | null;                          // last lesson opened
  code: Record<string, string>;                 // exercise id -> ISO time first solved (D-110)
  path: string;                                 // the learning path chosen, "all" for every lesson (D-194)
  basics: Record<string, boolean>;              // path id -> whether the basics are part of it; absent: not asked yet
}

const KEY = "academy.v1";
const EMPTY: Progress = { done: {}, quiz: {}, step: {}, exam: {}, last: null, code: {}, path: "all", basics: {} };

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<Progress>;
    return { done: p.done ?? {}, quiz: p.quiz ?? {}, step: p.step ?? {}, exam: p.exam ?? {}, last: p.last ?? null, code: p.code ?? {}, path: typeof p.path === "string" ? p.path : "all", basics: p.basics ?? {} };
  } catch {
    return EMPTY;
  }
}

let current: Progress = load();
const listeners = new Set<(p: Progress) => void>();

export function progress(): Progress {
  return current;
}

export function updateProgress(change: (p: Progress) => Progress): void {
  current = change(current);
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* not remembered in this window */ }
  listeners.forEach((fn) => fn(current));
}

export function markDone(id: string, done = true): void {
  updateProgress((p) => {
    const next = { ...p.done };
    if (done) next[id] = next[id] ?? new Date().toISOString();
    else delete next[id];
    return { ...p, done: next };
  });
}

export function recordQuiz(id: string, correct: number, total: number): void {
  updateProgress((p) => ({ ...p, quiz: { ...p.quiz, [id]: { correct, total } } }));
}

/** Keeps the best attempt. Passing needs 80 %. */
export function recordExam(track: string, correct: number, total: number): void {
  updateProgress((p) => {
    const old = p.exam[track];
    const better = !old || correct / total >= old.best / old.total;
    return { ...p, exam: { ...p.exam, [track]: { best: better ? correct : old.best, total: better ? total : old.total,
      passed: Boolean(old?.passed) || correct / total >= 0.8 } } };
  });
}

export function recordStep(id: string, step: number): void {
  if (current.step[id] === step && current.last === id) return;
  updateProgress((p) => ({ ...p, step: { ...p.step, [id]: step }, last: id }));
}

/** Forgets what was learned; the chosen path stays. */
export function resetProgress(): void {
  updateProgress((p) => ({ ...EMPTY, path: p.path, basics: p.basics }));
}

export function choosePath(path: string): void {
  updateProgress((p) => ({ ...p, path }));
}

/** Whether a path starts with the basics. */
export function setBasics(path: string, on: boolean): void {
  updateProgress((p) => ({ ...p, basics: { ...p.basics, [path]: on } }));
}

export function useProgress(): Progress {
  const [value, setValue] = useState(current);
  useEffect(() => {
    listeners.add(setValue);
    setValue(current);
    return () => { listeners.delete(setValue); };
  }, []);
  return value;
}

/** An exercise passed its checks (D-110). */
export function recordExercise(id: string): void {
  updateProgress((p) => (p.code[id] ? p : { ...p, code: { ...p.code, [id]: new Date().toISOString() } }));
}
