# Architecture (as read on 28 December 2026, commit 871c937 plus merge d5197e8)

> **In plain words:** how the app is built today, where its data comes from and what it stores.

Read for this: the project rules, the data, live, economy, options and engine code, the routes and the build. The 200+ lesson files and every screen file were not read line by line.

## Stack

| Part | What |
|---|---|
| Interface | React 19, TypeScript 5.9 (strict), Vite 8, lightweight-charts 5, KaTeX, two self-hosted fonts |
| Engine | Python (pandas, numpy, pyarrow, FastAPI) running **inside the browser** with Pyodide 314.0.2 in a web worker |
| Local mode | `python run.py` builds the same interface and serves it from the same Python code |
| Hosting | Vercel (Hobby), deploys from `main`; one small server function (`frontend/api/energy.js`) and two rewrites for US Treasury files |
| Accounts | Supabase sign-in only (publishable key in the page); no user data on a server |
| Tests | pytest (CPython and Pyodide), vitest, a browser check over the DevTools protocol (`scripts/ui_check.mjs`) |
| Automation | None on push (no CI configured) |

## Folders

| Folder | Holds |
|---|---|
| `frontend/src/live/` | Binance WebSockets, order book, candle and price feeds, request meter |
| `frontend/src/chart/`, `components/` | Charts, footprint, heatmap, drawings, tabs |
| `frontend/src/terminal/` | 69 functions, command line, panels, journal, backup |
| `frontend/src/options/`, `economy/`, `world/`, `news/`, `calendar/` | Calculations and loaders of those areas |
| `frontend/src/engine/` | Worker that runs the Python engine; `/api` requests go to it |
| `src/tradinglab/` | `data/` (adapters, Parquet cache), `orderflow/`, `backtest/`, `builder/`, `research/`, `options/`, `altdata/`, `api/` |
| `config/` | Contracts, execution costs, holidays, splits, legal settings |
| `scripts/` | Studies, verification against providers, note keeping |
| `Notes/` | The owner's Obsidian notes (decisions, findings, lessons, change log) |

## Data flow

```
Binance WebSocket ─► live/feed.ts, prices.ts, candleFeed.ts ─► charts, lists        (in the page)
Public REST APIs  ─► meteredFetch (Binance only) / fetch ──► screens               (in the page)
Page /api/...     ─► web worker ─► FastAPI app in Pyodide ─► Binance, Deribit ...
                                   └► Parquet cache in IndexedDB ("/data")
```

There is **no single market data service**. Several modules open their own connections (`feed.ts`, `prices.ts`, `oneMarket.ts`, the options and news feeds) and each keeps its own idea of "live".

## External sources

"Limit" is filled only where the code or a note states it; the others are to be checked under item 12.

| Source | Used from | Limit | Terms (as recorded in Legal → Data sources) |
|---|---|---|---|
| Binance `fapi.binance.com`, `fstream.binance.com`, `data.binance.vision`, `data-api.binance.vision` | page and engine | 2,400 weight/min per address (measured 2026-11-10); own meter pauses earlier | Vision datasets CC BY-NC-SA 4.0, non-commercial; Binance Terms for live data |
| Deribit REST and WebSocket | page and engine | not recorded | personal use only |
| BIS `stats.bis.org` | page | not recorded | free use with attribution, no extra charge |
| ECB, Frankfurter | page | not recorded | free with source named |
| US BLS, Treasury (through Vercel), Fiscal Data, New York Fed, EIA (through Vercel), CFTC | page, engine | not recorded | public domain or the office's terms |
| DBnomics | page | not recorded | free; BEA figures public domain |
| alternative.me, Wikimedia | engine | not recorded | attribution next to figures; CC0 |
| CoinLore | page | not recorded | free for websites with a visible link |
| Bluesky public API and jetstream | page | not recorded | texts belong to authors; headline and link only |
| NASA, USGS, IMF PortWatch, Digitraffic, Sentinel-2 (AWS) | page | PortWatch: shared quota | IMF: commercial use needs permission |
| Supabase | page | free tier | account e-mail only |

## Browser storage

- `localStorage`: `appearance.v1`, `chart.workspace.v1`, `academy.v1`, `academy.guideSide`, `research.trials`, `trials.v1`, `news.v1`, `chart.drawings.v1`, `chart.drawbar.v1`, `chart.setups.v1`, `alarms.v1`, `terminal.v1`, `economy.v1`, `options.v1`, `risk.v1`, `notes.v1`, `news.searches.v1`, `forward.v1`, `journal.v1`, `legal.ack`, and the sign-in key.
- IndexedDB: `/data` (engine: prices, trades, strategies, portfolios), `options-record`.
- Save file (`terminal/backup.ts`): JSON, mark `trading-research-backup`, version 1; settings, strategies, portfolios; no sign-in, no market data. Not encrypted.

## Calculation engine

Backtests, research, builder indicators, footprint history and gamma levels run in Python; live footprint, options screens and most indicators are computed again in TypeScript. Where both exist, golden files keep them equal (`gammaGolden.json`, `footprintGolden.json`, `volumeNodesGolden.json`).

## Build and deploy

`npm run build` = `build_engine.mjs` (packs the Python sources into `engine/bundle.json`), type check, `vite build`. `fetch_pyodide.mjs` downloads the Python runtime and checks its hashes. About 39 MB of files; the README states about 33 MB on a first visit. Content security policy in `frontend/vercel.json` and `src/tradinglab/legal.py`.

## Known limits of this shape

- Everything live stops when the page is closed: alerts, recording, forward checks.
- The in-browser engine is single threaded; long loads block other engine requests.
- A provider outage can only be bridged by files shipped with the app.
