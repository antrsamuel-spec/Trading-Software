---
tags: [session]
date: 2026-11-30
---

# 2026-11-30 S17 Browser engine

Up: [[Index]] · Plain English: [[PE-S17 Session 17 story]] · Phase: [[Phase 12 - Browser Engine]]

> **In plain words:** the whole app now runs in the visitor's browser, crypto only, with a type-to-search coin picker and updated legal texts.

**Owner request:** "would you be able to rewrite the whole app to run in the browser while keeping all features exactly as is? If yes, please do that. also, for one change, instead of the combobox for selecting the ticker, how about something where the user types in a ticker, only crypto this version, and it shows possible cryptos the user would want to select or relating ones to what they typed. Document everything, every new decision and change every affected file, including legal files"

**Done:**
1. **Feasibility first:** the full Python suite run inside Pyodide under Node (scratch runner) before any app change; fixes for threads and [[F-064 One Parquet file read gained columns from its folder names|F-064]].
2. **Engine in the browser** ([[D-092 The engine runs in the visitor's browser|D-092]]): `src/tradinglab/browser.py`, `frontend/src/engine/` (worker, client, protocol, start-up banner), `frontend/scripts/fetch_pyodide.mjs`, `build_engine.mjs`; `fileio.read_parquet_*`; thread-free paths in `orderflow/trades.py`, `altdata/service.py`; `create_app(browser=True)`; `tests/conftest.py` (in-process test client under Pyodide).
3. **Crypto markets** ([[D-093 Crypto only, markets from Binance's list|D-093]]): `ContractSpec.base_asset`/`tags`, `crypto_contracts`, `load_markets`; `defaultSymbol` in every tab ([[F-065 Tabs defaulted to ES and to a source the browser does not have|F-065]]); `MarketDataService.default_source`.
4. **Ticker search** ([[D-095 Ticker search instead of a drop-down|D-095]]): `frontend/src/tickers.ts`, `components/TickerSearch.tsx`, tests.
5. **Legal** ([[D-094 Direct connections, consent first, new legal model|D-094]]): consent-gated start; texts 01, 03, 06, 07, 08, 09, 10 rewritten, owner page removed, versions 2.0; CSP; `legal/access.ts`, `LegalTab.tsx`, `Notices.tsx`; licence list with the browser's Python packages; [[LG-37 The browser engine - legal consequences]] and update sections in LG-12, 14, 15, 16, 18, 19, 20, 23, 31, 32, 33, 35.
6. **Academy** moved to crypto: demonstrations on BTC/ETH, UTC-day sessions; lessons on markets, ticks, sessions, rolls, data quality and costs rewritten; others edited ([[Academy Index]]).
7. **Checks:** `scripts/ui_check.mjs` rewritten for the browser engine (engine hook, ticker search, consent and host checks, real CSV download, IndexedDB persistence); new `scripts/pyodide_tests.mjs` (the Python suite inside Pyodide); `scripts/public_check.mjs` removed (its owner sign-in no longer exists; server-mode rules stay covered by `tests/test_legal.py`). `run.py` and the server's messages no longer point to the removed owner page.
8. **Found by the new browser check and fixed:** [[F-066 A slow load left the previous coin's prices under the new coin's name|F-066]] (chart showed the old coin's prices while the new one loaded) and [[F-067 Clearing site data could not delete the engine's database|F-067]] (the clear button could not delete the engine's database while the engine ran), and [[F-068 Crypto daily bars were a day early and the forming day counted as complete|F-068]] (crypto daily bars a day early; the unfinished day counted as complete).

**Branch:** `browser-engine`. **Verification:** [[2026-11-30 S17 Verification]].
