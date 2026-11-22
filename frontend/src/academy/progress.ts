/**
 * Academy progress (D-090): which lessons are done, quiz scores, where you stopped. Kept in
 * this browser only (localStorage); a private window simply starts fresh.
 */
import { useEffect, useState } from "react";

export interface Progress {
  done: Record<string, string>;                 // lesson id -> ISO time completed
  quiz: Record<string, { correct: number; total: number }>;
  step: Record<string, number>;                 // lesson id -> last step viewed
  last: string | null;                          // last lesson opened
}

const KEY = "academy.v1";
const EMPTY: Progress = { done: {}, quiz: {}, step: {}, last: null };

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<Progress>;
    return { done: p.done ?? {}, quiz: p.quiz ?? {}, step: p.step ?? {}, last: p.last ?? null };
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

export function recordStep(id: string, step: number): void {
  if (current.step[id] === step && current.last === id) return;
  updateProgress((p) => ({ ...p, step: { ...p.step, [id]: step }, last: id }));
}

export function resetProgress(): void {
  updateProgress(() => EMPTY);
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
