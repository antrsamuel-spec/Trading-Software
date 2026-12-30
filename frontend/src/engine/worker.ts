/// <reference lib="webworker" />
/**
 * The research engine in the browser (D-092): the project's Python engine running under Pyodide
 * in this Web Worker. The page sends it the same /api requests the server used to answer.
 *
 * Storage: the price, trade and positioning caches, saved strategies and portfolios live in the
 * browser's IndexedDB (Pyodide's IDBFS at /data) and survive reloads. Nothing is sent anywhere
 * except the market-data requests to Binance and Deribit, made by this browser (D-094).
 */
import { guardNetwork } from "../netGuard";
import type { EngineMessage, EngineReply } from "./protocol";

declare const self: DedicatedWorkerGlobalScope;

interface Pyodide {
  FS: {
    mkdirTree(path: string): void;
    mount(type: unknown, opts: object, path: string): void;
    syncfs(populate: boolean, done: (err: unknown) => void): void;
    writeFile(path: string, data: string): void;
    readdir(path: string): string[];
    filesystems: { IDBFS: unknown };
    analyzePath(path: string): { exists: boolean };
  };
  loadPackage(names: string[], options?: { messageCallback?: (m: string) => void }): Promise<void>;
  runPythonAsync(code: string): Promise<unknown>;
  globals: { get(name: string): (...args: unknown[]) => Promise<string> | string };
}

const PACKAGES = ["numpy", "pandas", "pyarrow", "fastapi", "pydantic", "starlette", "anyio", "httpx", "python-dateutil",
  "pytz", "tzdata", "pyodide-http"];

let py: Pyodide | null = null;
let ready: Promise<void> | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let busy = 0;

const post = (msg: EngineReply) => self.postMessage(msg);

// Every request of the engine is reported to the page, which counts for both (F-117). The engine asks one after the other.
{
  const address = new WeakMap<XMLHttpRequest, string>(), { open, send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...a: unknown[]) { address.set(this, String(a[1])); return (open as (...x: unknown[]) => void).apply(this, a); } as typeof open;
  XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, body?: XMLHttpRequestBodyInit | null) {
    const done = () => {
      let refused: string | undefined;
      if (this.status === 418 || this.status === 429) refused = this.response instanceof ArrayBuffer ? new TextDecoder().decode(this.response) : String(this.response ?? "");
      post({ type: "asked", url: address.get(this) ?? "", refused });
    };
    this.addEventListener("loadend", done, { once: true });
    send.call(this, body);
  };
}
const progress = (stage: string, detail = "") => post({ type: "progress", stage, detail });

function syncfs(populate: boolean): Promise<void> {
  return new Promise((resolve) => py!.FS.syncfs(populate, () => resolve()));
}

let saving: Promise<void> = Promise.resolve();

/** Save the in-memory files to IndexedDB shortly after the last request. One save at a time: a second one while the
 *  first is still writing repeats its work, and the runtime warns about it (F-124). */
function persistSoon() {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    saving = saving.then(() => syncfs(false)).catch((e) => console.warn("saving:", e));
  }, 1500);
}

/** Background work (24-hour footprint history) runs only when no request is waiting. */
function idleSoon(delay = 1500) {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    if (!py || busy) return idleSoon(delay);
    let status = "error";
    try {
      status = String(await py.globals.get("background_step")());
    } catch (e) {
      console.warn("background loading:", e);   // tried again later; the charts do not depend on it
    }
    if (status === "ok") persistSoon();
    // Three requests per step: about 50 a minute, under half of Binance's limit (F-074).
    if (status === "ok" || status === "more") idleSoon(3000);
    else if (status === "error") idleSoon(30_000);
  }, delay);
}

async function start(base: string): Promise<void> {
  progress("runtime", "Downloading the Python runtime (first visit only)");
  const url = new URL(`${base}pyodide/`, self.location.origin).href;
  const mod = (await import(/* @vite-ignore */ `${url}pyodide.mjs`)) as { loadPyodide: (o: object) => Promise<Pyodide> };
  py = await mod.loadPyodide({ indexURL: url });
  progress("packages", "Loading numpy, pandas and pyarrow");
  await py.loadPackage(PACKAGES, { messageCallback: () => {} });

  progress("storage", "Opening this browser's storage");
  py.FS.mkdirTree("/data");
  py.FS.mount(py.FS.filesystems.IDBFS, {}, "/data");
  await syncfs(true);

  progress("engine", "Starting the research engine");
  const bundle = (await (await fetch(`${base}engine/bundle.json`)).json()) as { version: string; files: Record<string, string> };
  for (const [path, text] of Object.entries(bundle.files)) {
    const full = `/engine/${path}`;
    py.FS.mkdirTree(full.slice(0, full.lastIndexOf("/")));
    py.FS.writeFile(full, text);
  }
  for (const dir of ["/data/home", "/data/strategies", "/data/portfolios"]) py.FS.mkdirTree(dir);
  // The included example strategies, on first start only (a visitor's deletions stay deleted).
  if (!py.FS.analyzePath("/data/.examples-copied").exists) {
    for (const [path, text] of Object.entries(bundle.files)) {
      if (path.startsWith("strategies/")) py.FS.writeFile(`/data/${path}`, text);
    }
    py.FS.writeFile("/data/.examples-copied", bundle.version);
  }
  await py.runPythonAsync(`
import os, sys, json
os.environ["TRADING_HOME"] = "/data/home"
os.environ["TRADING_STRATEGIES_DIR"] = "/data/strategies"
os.environ["TRADING_PORTFOLIOS_DIR"] = "/data/portfolios"
os.environ["TRADING_RECORD_GAMMA"] = "0"
sys.dont_write_bytecode = True
sys.path.insert(0, "/engine/src")
from tradinglab.browser import patch_for_browser, create_browser_app, asgi_request, connect_markets, background_step as _step
from tradinglab.data import binance_http
patch_for_browser()
app = create_browser_app()

async def handle(method, url, body, headers_json):
    status, headers, data = await asgi_request(app, method, url, body.encode() if body else b"", json.loads(headers_json))
    return json.dumps({"status": status, "headers": headers, "body": data.decode("utf-8", "replace")})

def rest(seconds, refuse):
    binance_http.pause(seconds, refuse)

def connect():
    return connect_markets(app)

async def background_step():
    return await _step(app)
`);
  persistSoon();
  post({ type: "ready", version: bundle.version });
}

self.onmessage = async (event: MessageEvent<EngineMessage>) => {
  const msg = event.data;
  if (msg.type === "start") {
    if (!ready) guardNetwork(self, self.location.href, msg.hosts);
    ready ??= start(msg.base).catch((e: unknown) => {
      post({ type: "failed", error: e instanceof Error ? e.message : String(e) });
      throw e;
    });
    return;
  }
  try {
    await ready;
  } catch {
    return;
  }
  if (msg.type === "rest") { py!.globals.get("rest")(msg.seconds, msg.refuse); return; }
  if (msg.type === "connect") {
    try {
      busy++;
      const count = Number(await py!.globals.get("connect")());
      persistSoon();
      post({ type: "connected", id: msg.id, count });
    } catch (e) {
      post({ type: "connected", id: msg.id, count: 0, error: e instanceof Error ? e.message : String(e) });
    } finally {
      busy--;
    }
    return;
  }
  if (msg.type === "request") {
    busy++;
    try {
      const raw = String(await py!.globals.get("handle")(msg.method, msg.url, msg.body ?? "", JSON.stringify(msg.headers ?? {})));
      const out = JSON.parse(raw) as { status: number; headers: Record<string, string>; body: string };
      post({ type: "response", id: msg.id, ...out });
    } catch (e) {
      const message = e instanceof Error ? e.message.split("\n").filter(Boolean).slice(-1)[0] ?? e.message : String(e);
      post({ type: "response", id: msg.id, status: 500, headers: { "content-type": "application/json" },
        body: JSON.stringify({ error: "engine_error", message: `The research engine failed: ${message}` }) });
    } finally {
      busy--;
      persistSoon();
      idleSoon();
    }
  }
};
