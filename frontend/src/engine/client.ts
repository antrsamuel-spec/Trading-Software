/**
 * The page's side of the in-browser engine (D-092): starts the worker once, forwards /api
 * requests to it and reports start-up progress. `engineFetch` has the shape of `fetch` for the
 * parts the API client uses, so the rest of the app is unchanged.
 */
import { useEffect, useState } from "react";

import { allowedHosts } from "../connections";
import { banEnd, budget, costOf, FULL_LIMIT } from "../live/budget";
import type { EngineMessage, EngineReply } from "./protocol";

export interface EngineStatus {
  state: "starting" | "ready" | "failed" | "stopped";
  stage: string;
  detail: string;
  error?: string;
}

let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, (reply: EngineReply) => void>();
const listeners = new Set<(s: EngineStatus) => void>();
let status: EngineStatus = { state: "starting", stage: "runtime", detail: "Starting the research engine" };
let readyPromise: Promise<void> | null = null;

function setStatus(next: EngineStatus) {
  status = next;
  listeners.forEach((fn) => fn(status));
}

let stopped = false;
const rest = (seconds: number, refuse: boolean) => worker?.postMessage({ type: "rest", seconds, refuse } satisfies EngineMessage);
budget.onClose((until) => rest(Math.ceil((until - Date.now()) / 1000), true));

function ensureWorker(): Worker {
  if (worker) return worker;
  if (stopped) throw new Error("The engine was stopped. Reload the page to start it again.");
  worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  readyPromise = new Promise((resolve, reject) => {
    worker!.onmessage = (event: MessageEvent<EngineReply>) => {
      const msg = event.data;
      if (msg.type === "progress") setStatus({ state: "starting", stage: msg.stage, detail: msg.detail });
      else if (msg.type === "ready") { setStatus({ state: "ready", stage: "ready", detail: "" }); resolve(); }
      else if (msg.type === "failed") { setStatus({ state: "failed", stage: "failed", detail: "", error: msg.error }); reject(new Error(msg.error)); }
      else if (msg.type === "asked") {
        budget.add(costOf(msg.url) ?? 0);
        if (msg.refused !== undefined && costOf(msg.url) !== null) budget.close(banEnd(msg.refused, Date.now()));
        else if (budget.used() > FULL_LIMIT) rest(20, false);
      } else if ("id" in msg) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
    };
  });
  readyPromise.catch(() => {});
  worker.postMessage({ type: "start", base: import.meta.env.BASE_URL, hosts: allowedHosts() } satisfies EngineMessage);
  return worker;
}

function send<T extends EngineReply>(msg: EngineMessage & { id: number }): Promise<T> {
  const w = ensureWorker();
  return new Promise((resolve) => {
    waiting.set(msg.id, (reply) => resolve(reply as T));
    w.postMessage(msg);
  });
}

export function startEngine(): void {
  ensureWorker();
  if (typeof window !== "undefined") window.__engineFetch = engineFetch;
}

/**
 * Stop the engine for good on this page (used before deleting the site's data): terminating the
 * worker closes its IndexedDB connection, so the database can be deleted, and stops it from writing
 * its in-memory files back afterwards. A reload starts a new engine.
 */
export function stopEngine(reason: string): void {
  stopped = true;
  worker?.terminate();
  worker = null;
  readyPromise = Promise.reject(new Error(reason));
  readyPromise.catch(() => {});
  waiting.clear();
  setStatus({ state: "stopped", stage: "stopped", detail: "", error: reason });
}

export function engineReady(): Promise<void> {
  ensureWorker();
  return readyPromise!;
}

/** Load the full list of crypto perpetuals from Binance (only after the visitor agreed, D-094). */
export async function connectMarkets(): Promise<number> {
  await engineReady();
  const reply = await send<Extract<EngineReply, { type: "connected" }>>({ type: "connect", id: nextId++ });
  if (reply.error) throw new Error(reply.error);
  return reply.count;
}

/** A Response-like answer from the engine. */
export interface EngineResponse {
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  json(): Promise<unknown>;
  text(): Promise<string>;
}

/**
 * Test hook for scripts/ui_check.mjs (D-092): the interface's requests never pass through
 * window.fetch, so the checker simulates old data or a failed provider here. A hook returns a
 * new URL, a fake answer, or nothing to leave the request alone. It only affects the tab it runs in.
 */
type Intercept = (url: string) => string | { status: number; body: string } | undefined;
declare global {
  interface Window { __engineIntercept?: Intercept; __engineFetch?: typeof engineFetch }
}

function fakeResponse(status: number, body: string): EngineResponse {
  return { ok: status >= 200 && status < 300, status, headers: { get: () => "application/json" },
    json: async () => JSON.parse(body), text: async () => body };
}

export async function engineFetch(url: string, init?: RequestInit): Promise<EngineResponse> {
  await engineReady();
  const hooked = typeof window === "undefined" ? undefined : window.__engineIntercept?.(url);
  if (typeof hooked === "string") url = hooked;
  else if (hooked) return fakeResponse(hooked.status, hooked.body);
  const headers: Record<string, string> = {};
  new Headers(init?.headers).forEach((v, k) => { headers[k] = v; });
  const reply = await send<Extract<EngineReply, { type: "response" }>>({
    type: "request", id: nextId++, method: init?.method ?? "GET", url,
    body: typeof init?.body === "string" ? init.body : undefined, headers,
  });
  const lower = Object.fromEntries(Object.entries(reply.headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: reply.status >= 200 && reply.status < 300,
    status: reply.status,
    headers: { get: (name: string) => lower[name.toLowerCase()] ?? null },
    json: async () => JSON.parse(reply.body),
    text: async () => reply.body,
  };
}

export function useEngineStatus(): EngineStatus {
  const [value, setValue] = useState(status);
  useEffect(() => {
    listeners.add(setValue);
    setValue(status);
    return () => { listeners.delete(setValue); };
  }, []);
  return value;
}
