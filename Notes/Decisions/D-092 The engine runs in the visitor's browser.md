---
id: D-092
date: 2026-11-30
status: active
tags: [decision, architecture, hosting]
---

# D-092: The engine runs in the visitor's browser

Index: [[DECISIONS]] · Decided 2026-11-30 · Plain English: [[PE-27 The app runs in your browser]] · Phase: [[Phase 12 - Browser Engine]]

> **In plain words:** the whole program, including the Python part that does the calculations, now runs inside the visitor's browser. The website no longer needs your PC to be switched on.

**Decision:**
- **Same engine, new place.** The existing Python package (`src/tradinglab`) runs unchanged in **Pyodide 314.0.2** (CPython 3.14 compiled to WebAssembly) inside a module **Web Worker** (`frontend/src/engine/worker.ts`). The FastAPI app is called in-process through ASGI (`browser.asgi_request`); the interface's `/api/...` calls go to the worker via `engineFetch` (`frontend/src/engine/client.ts`) instead of the network. Every feature keeps its code path, tests and numbers.
- **Self-hosted runtime.** `frontend/scripts/fetch_pyodide.mjs` downloads Pyodide and the needed wheels at build time and checks each against the SHA-256 in `pyodide-lock.json`; they are served from `/pyodide/` on our own host (no CDN at runtime). `frontend/scripts/build_engine.mjs` packs the Python source, `config/*.toml` and the example strategies into `public/engine/bundle.json`. Both run as `predev`/`prebuild`.
- **No threads in the browser.** `browser.patch_for_browser()` runs `anyio.to_thread.run_sync` directly and routes `urllib` through synchronous XHR (`pyodide_http`). Background work (the 24-hour footprint history) is stepped by the worker when idle (`HistoryLoader.step()` / `has_pending()`); positioning downloads run one after another. `IN_BROWSER` (`sys.platform == "emscripten"`) marks the few places that differ.
- **Storage on the device.** IndexedDB (IDBFS) mounted at `/data` holds the cache, strategies and portfolios; written back 1.5 s after a change. The two example strategies are copied on first start.
- **Server mode stays.** `python run.py` still builds and serves the site (now the browser engine too) and the FastAPI server for scripts; its public-access rules (D-091) apply only to that server's API.
- **Test hook.** `window.__engineIntercept` / `window.__engineFetch` let `scripts/ui_check.mjs` simulate stale data and provider failures, because requests no longer pass through `window.fetch`. It affects only the tab it runs in.

**Why:** owner request (2026-11-30): "rewrite the whole app to run in the browser while keeping all features exactly as is". Before, the public site forwarded every request to the owner's PC through Tailscale Funnel (D-089), which had to be running.

**Cost:** about 33 MB downloaded once on the first visit (cached afterwards); about 12 s to start on a fast connection.

**Evidence:** Python suite inside Pyodide 572 passed, 1 skipped (a thread stress test); native suite 573 passed; [[2026-11-30 S17 Verification]].

Supersedes the engine part of [[D-089 Vercel hosts the interface, the engine stays on the PC|D-089]].
