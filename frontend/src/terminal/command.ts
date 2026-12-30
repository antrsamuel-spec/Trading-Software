/**
 * Reads what was typed on the command line (D-123): a market, a function, or both, in either order, and what the
 * function needs. "BTC GP 5M", "gp eth", "bitcoin", "N etf", "GP HELP", or the number of a menu line.
 */
import type { SymbolInfo } from "../api";
import { coinName, exactTicker, suggest } from "../tickers";
import { findFn, FUNCTIONS, type Fn } from "./functions";

export interface Command { symbol: string | null; fn: Fn | null; arg: string }
export type Parsed = { ok: true; command: Command } | { ok: true; pick: number } | { ok: true; lesson: string } | { ok: false; message: string };

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** The page meant by these words: its name, its code, or another word for it. */
function pageNamed(words: string[]): Fn | undefined {
  const said = plain(words.join(" "));
  return FUNCTIONS.find((f) => plain(f.name) === said) ?? (words.length === 1 ? findFn(words[0]!) : undefined)
    ?? FUNCTIONS.find((f) => f.also.some((a) => plain(a) === said)) ?? FUNCTIONS.find((f) => plain(f.name).startsWith(said));
}

/** Words people add out of habit; every market here is a perpetual. */
const FILLER = new Set(["GO", "<GO>", "CRYPTO", "CURNCY", "PERP"]);

function market(symbols: readonly SymbolInfo[], word: string): SymbolInfo | undefined {
  const list = symbols as SymbolInfo[];
  return exactTicker(list, word) ?? exactTicker(list, word.replace(/[-/]?USDT?$/i, "") || word)
    ?? (word.length > 2 ? list.find((s) => coinName(s).toLowerCase() === word.toLowerCase()) : undefined);
}

export function parseCommand(text: string, symbols: readonly SymbolInfo[]): Parsed {
  const raw = text.trim().split(/\s+/).filter((w) => w && w.toUpperCase() !== "<GO>");
  // After N and NOTE come words to search for: there "crypto" is a word like any other.
  const search = raw.findIndex((w, k) => k < 3 && ["N", "NOTE"].includes(findFn(w)?.code ?? "") && raw.slice(0, k).every((x) => !findFn(x)));
  const words = raw.filter((w, k) => (search >= 0 && k > search) || !FILLER.has(w.toUpperCase()));
  if (!words.length) return { ok: false, message: "Type a market and a function, for example BTC GP." };
  const first = words[0]!, second = words[1];
  if (words.length === 1 && /^\d{1,2}$/.test(first)) return { ok: true, pick: Number(first) };
  // "FPC academy", "footprint academy": the lesson of that page. A coin in front does not matter.
  if (raw.length > 1 && /^(ACADEMY|LESSON)$/i.test(raw[raw.length - 1]!)) {
    const before = raw.slice(0, -1);
    const find = (words: string[]): Fn | undefined => pageNamed(words) ?? (words.length > 1 && /^(chart|window|page)$/i.test(words[words.length - 1]!) ? pageNamed(words.slice(0, -1)) : undefined);
    const named = find(before) ?? (before.length > 1 && market(symbols, before[0]!) ? find(before.slice(1)) : undefined);
    if (!named) return { ok: false, message: `No page is called "${before.join(" ")}". Click the function bar to see them all.` };
    return named.lesson ? { ok: true, lesson: named.lesson } : { ok: false, message: `${named.name} has no lesson of its own.` };
  }
  // Habit from other terminals: the intraday chart is the price chart on one-minute candles.
  const intraday = words.slice(0, 2).some((w) => /^(GIP|INTRADAY)$/i.test(w));
  const go = (symbol: string | null, fn: Fn | null, arg: string[]): Parsed => ({ ok: true, command: { symbol, fn, arg: arg.join(" ") || (intraday && fn?.code === "GP" ? "1M" : "") } });
  const f1 = findFn(first), f2 = second ? findFn(second) : undefined, m1 = market(symbols, first);
  if (f1 && f2?.code === "HELP") return go(null, f2, [f1.code]);
  if (f1?.code === "HELP") return go(null, f1, f2 ? [f2.code] : []);
  // A country or a currency may come first: "JAPAN COUN", "EUR FX 5Y".
  const f3 = words[2] ? findFn(words[2]) : undefined;
  if (f2?.group === "Economy" && !f1) return go(null, f2, [first, ...words.slice(2)]);
  if (f3?.group === "Economy" && !f1 && !f2) return go(null, f3, [first, second!, ...words.slice(3)]);
  // Some tickers are also functions (W, HP): in front of a function the word is the market.
  if (m1 && f2) return go(m1.symbol, f2, words.slice(2));
  if (f1) {
    // "NOTE ALL" means every note, although a coin has the ticker ALL; "ALL NOTE" is that coin.
    const m2 = second && !(f1.code === "NOTE" && /^all$/i.test(second)) && f1.group !== "Economy" && !["N", "W", "MOST", "MAP", "SECT", "CORR", "PERF", "NITE", "RISK", "EQS", "SAVE"].includes(f1.code) ? market(symbols, second) : undefined;
    return m2 ? go(m2.symbol, f1, words.slice(2)) : go(null, f1, words.slice(1));
  }
  if (m1) return words.length === 1 ? go(m1.symbol, null, []) : { ok: false, message: `"${second}" is not a function. Type HELP for the list.` };
  return { ok: false, message: `No market or function is called "${first}". Type HELP for the list of functions.` };
}

export interface Suggestion { run: string; code: string; label: string; kind: "market" | "function" | "recent" }

/** What could be meant while typing: functions by code or name, markets by ticker or name. */
export function suggestCommands(text: string, symbols: readonly SymbolInfo[], recent: readonly string[], limit = 9): Suggestion[] {
  if (!text.trim()) return recent.slice(0, limit).map((r) => ({ run: r, code: r, label: "", kind: "recent" }));
  const words = text.trimStart().split(/\s+/), last = words[words.length - 1]!.toUpperCase();
  const asFn = (prefix: string) => (f: Fn): Suggestion => ({ run: `${prefix}${f.code}`, code: f.code, label: f.name, kind: "function" });
  const score = (f: Fn): number => f.code === last ? 4 : f.code.startsWith(last) ? 3 : f.also.some((a) => a.startsWith(last)) ? 2
    : last.length > 1 && f.name.toUpperCase().split(/\W+/).some((w) => w.startsWith(last)) ? 1 : 0;
  const matching = FUNCTIONS.map((f) => ({ f, v: score(f) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).map((x) => x.f);
  if (words.length > 1) {
    const head = words.length === 2 ? market(symbols, words[0]!) : undefined;
    return head ? (last ? matching : FUNCTIONS.filter((f) => f.market)).slice(0, limit).map(asFn(`${head.symbol} `)) : [];
  }
  const coins = suggest(symbols as SymbolInfo[], last, 6).matches.map((s): Suggestion => ({ run: s.symbol, code: s.symbol, label: coinName(s), kind: "market" }))
    // A ticker that is also a function cannot be loaded by its name alone.
    .map((s) => (findFn(s.code) ? { ...s, run: `${s.code} DES` } : s));
  const fns = matching.map(asFn(""));
  // An exact ticker is what most people mean; otherwise functions come first.
  return (coins[0]?.code === last && !findFn(last) ? [coins[0]!, ...fns.slice(0, 4), ...coins.slice(1)] : [...fns.slice(0, 5), ...coins]).slice(0, limit);
}

/** "5M" -> "5m" if the app has that timeframe. */
export function timeframe(arg: string, allowed: readonly string[]): string | null {
  const a = arg.trim().toLowerCase();
  return allowed.includes(a) ? a : null;
}
