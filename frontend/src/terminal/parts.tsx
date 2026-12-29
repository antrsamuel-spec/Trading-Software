/** Small parts shared by the terminal's screens (D-123). */
import type { ExecutionSettings } from "../api";
import type { DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import type { Tool } from "../chart/drawTools";
import type { Look } from "../chart/look";
import { record } from "../errorLog";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { Meta, SymbolInfo } from "../api";
import { grouped, pricePrecision, type Zone } from "../format";
import { priceBoard } from "../live/prices";
import { nextTry } from "../nextTry";
import { subscribeTerminal, terminal, type Page } from "./store";

/** What the desktop hands to its chart windows. */
export interface ChartHost {
  /** Start of the element ids: the first chart has the plain ones. */
  prefix: string;
  /** The window in front: its keyboard shortcuts are on. */
  active: boolean;
  tool: Tool;
  onToolDone: () => void;
  demo: DemoRequest | null;
  onDemo?: (key: string, result: DemoResult | "loading") => void;
  execution?: ExecutionSettings;
  /** Gives every chart window the same look. */
  onLookAll: (look: Look) => void;
}
export interface ScreenProps { i: number; page: Page; meta: Meta; zone: Zone; visible: boolean; symbol: SymbolInfo | undefined; host?: ChartHost }

export const useTerminal = () => useSyncExternalStore(subscribeTerminal, terminal);

/** Redraws when a feed has news, at most every `ms`, and every two seconds so that "not live" appears by itself. */
export function useFeed(subscribe: ((fn: () => void) => () => void) | null, key: string, ms = 150): void {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!subscribe) return;
    let timer: number | null = null;
    const bump = () => redraw((n) => n + 1);
    const off = subscribe(() => { timer ??= window.setTimeout(() => { timer = null; bump(); }, ms); });
    const clock = window.setInterval(bump, 2000);
    return () => { off(); window.clearInterval(clock); if (timer !== null) window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** Trade-by-trade prices of these markets on the shared price connection. */
export function usePrices(owner: string, binance: readonly string[], active: boolean): void {
  const key = active ? binance.join() : "";
  useEffect(() => {
    const board = priceBoard();
    board.watch(key ? key.split(",") : [], owner);
    return () => board.stop(owner);
  }, [key, owner]);
  useFeed(active ? (fn) => priceBoard().subscribe(fn) : null, `${owner}:${key}`, 100);
}

/** A number that lights up briefly in green or red when it rises or falls. */
export function Tick({ value, children, className = "" }: { value: number | null; children: React.ReactNode; className?: string }) {
  const seen = useRef<{ value: number | null; n: number; way: string }>({ value, n: 0, way: "" });
  const s = seen.current;
  if (value !== s.value) {
    const way = value === null || s.value === null ? "" : value > s.value ? " tick-up" : " tick-down";
    seen.current = { value, n: s.n + 1, way };
  }
  // A new key starts the animation again.
  return <span key={seen.current.n} className={`${className}${seen.current.way}`}>{children}</span>;
}

export const priceText = (v: number | null | undefined, s: SymbolInfo | undefined): string => {
  return v == null ? "…" : grouped(v, pricePrecision(s?.tick_size ?? 0.01));
};
export const pct = (v: number | null | undefined, digits = 2): string => (v == null ? "…" : `${v >= 0 ? "+" : ""}${(v * 100).toFixed(digits)}%`);
export const side = (v: number | null | undefined): string => (v == null || v === 0 ? "" : v > 0 ? "up" : "down");

/** Says whether what is on screen is live. */
export function LiveState({ live, what }: { live: boolean; what: string }) {
  return <span className={`live-status ${live ? "muted" : "warn"}`} data-state={live ? "live" : "silent"}>{live ? `Live: ${what}` : `Not live: waiting for ${what}`}</span>;
}

/** Loads something for a page, again every `every` ms and sooner after a failure. Values of an earlier page are never shown for the new one. */
export function useLoad<T>(load: (() => Promise<T>) | null, key: string, every = 0): { data: T | null; error: string | null; ready: boolean; retry: () => void } {
  const [got, setGot] = useState<{ key: string; data: T | null; error: string | null }>({ key: "", data: null, error: null });
  const [asked, setAsked] = useState(0), retryNow = useCallback(() => setAsked((n) => n + 1), []);
  useEffect(() => {
    if (!load) return;
    let live = true, failures = 0, retry = 0;
    const run = () => load().then((data) => { if (!live) return; failures = 0; window.clearTimeout(retry); setGot({ key, data, error: null }); },
      (e: unknown) => {
        if (!live) return;
        record(key, e);
        setGot((g) => ({ key, data: g.key === key ? g.data : null, error: e instanceof Error ? e.message : String(e) }));
        const wait = nextTry(++failures, every);
        window.clearTimeout(retry);
        if (wait !== null) retry = window.setTimeout(() => void run(), wait);
      });
    void run();
    const timer = every ? window.setInterval(() => void run(), every) : null;
    return () => { live = false; window.clearTimeout(retry); if (timer !== null) window.clearInterval(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, every, load === null, asked]);
  // `ready`: an answer is there, even if the answer is "none" (null).
  return got.key === key ? { ...got, ready: true, retry: retryNow } : { data: null, error: null, ready: false, retry: retryNow };
}
