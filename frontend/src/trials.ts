/**
 * The research log (D-134): every different rule tested in the Research tab, Backtest, Optimize, Portfolio and Robustness,
 * per research question. Each row holds the hash of the row before it, so a removed or changed row shows.
 * The number of different rules sets how good a result must be. Kept in this browser only.
 */
import { useSyncExternalStore } from "react";

import type { Setup } from "./setup";

export const TRIALS_KEY = "trials.v1";
const OLD_KEY = "research.trials";

export type Kind = "question" | "lock" | "signal" | "backtest" | "optimize" | "portfolio" | "ranking" | "carry" | "condition" | "scan" | "elsewhere";
/** `rules`: fingerprints; `n`: for "elsewhere", how many rules were tried outside the log. */
export interface Row { at: number; kind: Kind; text: string; rules: string[]; n: number; prev: string; hash: string }

// ---- Fingerprints ----------------------------------------------------------------------------------------------------
const K = new Uint32Array(64), H0 = new Uint32Array(8);
{
  const frac = (x: number) => ((x - Math.floor(x)) * 2 ** 32) >>> 0;
  let found = 0;
  for (let n = 2; found < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    if (found < 8) H0[found] = frac(Math.sqrt(n));
    K[found++] = frac(Math.cbrt(n));
  }
}
/** SHA-256 without waiting (the browser's own version only answers later, and not on plain http). */
export function sha256(text: string): string {
  const data = new TextEncoder().encode(text), size = ((data.length + 72) >> 6) << 6, buf = new Uint8Array(size);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(size - 8, Math.floor(data.length / 2 ** 29));
  view.setUint32(size - 4, (data.length * 8) >>> 0);
  const h = H0.slice(), w = new Uint32Array(64), r = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < size; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15]!, b = w[i - 2]!;
      w[i] = w[i - 16]! + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7]! + (r(b, 17) ^ r(b, 19) ^ (b >>> 10));
    }
    const s = h.slice();
    for (let i = 0; i < 64; i++) {
      const e = s[4]!, a = s[0]!;
      const t1 = (s[7]! + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & s[5]!) ^ (~e & s[6]!)) + K[i]! + w[i]!) >>> 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & s[1]!) ^ (a & s[2]!) ^ (s[1]! & s[2]!))) >>> 0;
      s.copyWithin(1, 0, 7);
      s[4] = s[4]! + t1;
      s[0] = t1 + t2;
    }
    for (let i = 0; i < 8; i++) h[i] = h[i]! + s[i]!;
  }
  return [...h].map((x) => x.toString(16).padStart(8, "0")).join("");
}
/** JSON with sorted keys and no spaces; nothing (null, undefined) is left out, so it cannot make two rules differ. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.entries(v).filter(([, x]) => x !== null && x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, x]) => `${JSON.stringify(k)}:${canonical(x)}`).join(",")}}`;
  }
  return JSON.stringify(v ?? null);
}
export const fingerprint = (rule: unknown): string => sha256(canonical(rule)).slice(0, 12);

/**
 * What makes a backtest another rule: market, bar size, strategy, its settings and the risk rules. Not the length of
 * the history, the fees or the capital: the same rule on more data is still the same rule.
 * `version` is the content of a Builder strategy, which can change under the same name.
 */
export function setupRule(s: Pick<Setup, "strategy" | "params" | "risk"> & { selection: { symbol: string; interval: string } }, version?: string): unknown {
  const params: Record<string, number> = {}, varied: Record<string, number> = {};
  for (const [k, v] of Object.entries(s.params)) if (k.startsWith("risk.")) varied[k.slice(5)] = v; else params[k] = v;
  return { strategy: s.strategy, version, symbol: s.selection.symbol, interval: s.selection.interval, params, risk: s.risk ? { ...s.risk, ...varied } : null };
}

/** Every combination of a grid, in the order the engine tries them. */
export function combinations(grid: Record<string, number[]>): Record<string, number>[] {
  return Object.entries(grid).reduce<Record<string, number>[]>((all, [k, values]) => all.flatMap((c) => values.map((v) => ({ ...c, [k]: v }))), [{}]);
}

// ---- The bar ---------------------------------------------------------------------------------------------------------
/** Inverse of the normal distribution (Acklam), then one Newton-Halley step with a series for the tail. */
export function inverseNormal(p: number): number {
  if (p < 0.5) return -inverseNormal(1 - p);
  const q = Math.sqrt(-2 * Math.log(1 - p));
  let x = p === 0.5 ? 0 : q - (2.515517 + 0.802853 * q + 0.010328 * q * q) / (1 + 1.432788 * q + 0.189269 * q * q + 0.001308 * q ** 3);
  for (let i = 0; i < 4; i++) x += (upperTail(x) - (1 - p)) / (Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI));
  return x;
}
function upperTail(x: number): number {
  const pdf = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  if (x < 3) {
    let term = x, sum = x;
    for (let k = 1; k < 80; k++) { term *= (x * x) / (2 * k + 1); sum += term; }
    return 0.5 - pdf * sum;
  }
  let f = x;
  for (let k = 60; k > 0; k--) f = x + k / f;
  return pdf / f;
}
/** |t| needed after `n` different rules (the same formula as the engine's research/signal.py). */
export const requiredT = (n: number): number => inverseNormal(1 - 0.025 / Math.max(n, 1));
/** t of an average return above zero, from a yearly Sharpe ratio and the length of the test. */
export function sharpeT(sharpe: number | null, start: string, end: string): number | null {
  const years = (Date.parse(end) - Date.parse(start)) / (365.25 * 86400e3);
  return sharpe === null || !(years > 0) ? null : sharpe * Math.sqrt(years);
}

// ---- The log ---------------------------------------------------------------------------------------------------------
const KINDS: Kind[] = ["question", "lock", "signal", "backtest", "optimize", "portfolio", "ranking", "carry", "condition", "scan", "elsewhere"];
const rowHash = (r: Omit<Row, "hash">): string => sha256(r.prev + canonical([r.at, r.kind, r.text, r.rules, r.n]));
export function chain(log: readonly Row[], row: Omit<Row, "prev" | "hash">): Row[] {
  const full = { ...row, prev: log[log.length - 1]?.hash ?? "" };
  return [...log, { ...full, hash: rowHash(full) }];
}
/** The first row that does not fit the one before it, or null. */
export function brokenAt(log: readonly Row[]): number | null {
  let prev = "";
  for (const [i, r] of log.entries()) { if (r.prev !== prev || r.hash !== rowHash(r)) return i; prev = r.hash; }
  return null;
}
function clean(raw: unknown): Row[] {
  return (Array.isArray(raw) ? raw as Partial<Row>[] : []).filter((r): r is Row => !!r && Number.isFinite(r.at) && KINDS.includes(r.kind!)
    && typeof r.text === "string" && Array.isArray(r.rules) && r.rules.every((x) => typeof x === "string") && Number.isFinite(r.n) && typeof r.prev === "string" && typeof r.hash === "string");
}

export interface Question { name: string; started: number | null; rows: Row[]; /** different rules */ rules: Set<string>; elsewhere: number; /** rules tried, at least those known */ tried: number; lock: Row | null }
/** The question being worked on: everything since the last "question" row. */
export function currentQuestion(log: readonly Row[]): Question {
  const all = questions(log);
  return all[all.length - 1]!;
}
export function questions(log: readonly Row[]): Question[] {
  const out: Question[] = [{ name: "Question 1", started: log[0]?.at ?? null, rows: [], rules: new Set(), elsewhere: 0, tried: 0, lock: null }];
  for (const r of log) {
    if (r.kind === "question") {
      const open = { name: r.text, started: r.at, rows: [r], rules: new Set<string>(), elsewhere: 0, tried: 0, lock: null };
      if (out.length === 1 && !out[0]!.rows.length) out[0] = open; else out.push(open);
      continue;
    }
    const q = out[out.length - 1]!;
    q.rows.push(r);
    for (const x of r.rules) q.rules.add(x);
    if (r.kind === "elsewhere") q.elsewhere = r.n;
    if (r.kind === "lock") q.lock = r;
    q.tried = q.rules.size + q.elsewhere;
  }
  return out;
}
/** How many rules were tried once these are counted as well. */
export const triedWith = (q: Question, rules: readonly string[]): number => q.elsewhere + new Set([...q.rules, ...rules]).size;

let cached: { text: string | null; log: Row[]; question: Question } | null = null;
const listeners = new Set<() => void>();
function state() {
  let text: string | null = null;
  try {
    text = localStorage.getItem(TRIALS_KEY);
    const old = Number(localStorage.getItem(OLD_KEY));
    if (text === null && old > 1) { // the plain counter of the Research tab before the log existed
      text = JSON.stringify(chain([], { at: Date.now(), kind: "elsewhere", text: "Counted before this log existed", rules: [], n: Math.round(old) - 1 }));
      localStorage.setItem(TRIALS_KEY, text);
    }
    localStorage.removeItem(OLD_KEY);
  } catch { /* private window */ }
  if (cached?.text === text) return cached;
  let log: Row[] = [];
  try { log = clean(JSON.parse(text ?? "[]")); } catch { /* unreadable: starts empty */ }
  return (cached = { text, log, question: currentQuestion(log) });
}
export const trialLog = (): Row[] => state().log;
export const question = (): Question => state().question;

/** Adds one row. Another window of this app may have added rows in the meantime: the stored log is read again first. */
export function addRow(kind: Kind, text: string, rules: string[] = [], at = Date.now(), n = 0): void {
  const log = chain(state().log, { at, kind, text: text.slice(0, 200), rules: [...new Set(rules)], n }), json = JSON.stringify(log);
  let kept: string | null = json;
  try { localStorage.setItem(TRIALS_KEY, json); } catch { kept = cached?.text ?? null; } // no room: counted until the page closes
  cached = { text: kept, log, question: currentQuestion(log) };
  for (const fn of listeners) fn();
}
export const startQuestion = (name: string): void => addRow("question", name.trim() || `Question ${questions(trialLog()).length + (trialLog().length ? 1 : 0)}`);
/** Sets the total by hand: rules tried outside this app. Never below what the log knows. */
export function setTried(total: number): void {
  const q = question(), n = Math.min(99_999, Math.max(0, Math.round(total) - q.rules.size));
  if (Number.isFinite(n) && n !== q.elsewhere) addRow("elsewhere", "Tried outside this app", [], Date.now(), n);
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  const other = (e: StorageEvent) => { if (e.key === TRIALS_KEY || e.key === null) fn(); };
  window.addEventListener("storage", other);
  return () => { listeners.delete(fn); window.removeEventListener("storage", other); };
}
export const useTrialLog = (): Row[] => useSyncExternalStore(subscribe, trialLog);
export const useQuestion = (): Question => useSyncExternalStore(subscribe, question);
