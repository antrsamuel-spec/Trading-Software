---
tags: [phase]
phase: 12
---

# Phase 12 - Browser Engine

Up: [[Index]] · Session: [[2026-11-30 S17 Browser engine]] · Verification: [[2026-11-30 S17 Verification]] · Plain English: [[PE-27 The app runs in your browser]]

> **In plain words:** the whole app now runs inside the visitor's browser, for every crypto perpetual on Binance, with a type-to-search coin picker. Your PC no longer needs to be on for the website.

## What works (verified)
- The Python engine runs in Pyodide in a Web Worker; every tab works as before (chart, footprints, gamma, backtest, optimize, robustness, portfolio, builder, research, Academy, Legal, Appearance)
- About 520 Binance USD-M perpetuals from Binance's live market list; BTC and ETH keep options data (gamma, DVOL)
- Ticker search with related coins and categories in every tab
- Saved strategies and portfolios and the data cache persist in the browser (IndexedDB)
- No request to anyone but the site before the first-visit notice is confirmed; afterwards only Binance and Deribit
- Legal texts 2.0 for the new model; licence list includes Pyodide, CPython and the browser Python packages
- Python suite passes natively (573) and inside Pyodide (572 + 1 skipped); frontend 79 tests

## Limits
- First visit downloads about 33 MB (cached afterwards); start-up about 12 s on a fast connection, longer on slow ones
- Heavy work (long order-flow backtests, robustness, signal lab over 180 days) runs on the visitor's device and is slower on phones
- Futures (ES, NQ, ...) are not in this version: their sources do not allow browser access or public use
- Where Binance is blocked (e.g. the USA), markets do not load
- The Vercel project must build with files outside `frontend/` ([[Needs Owner]])

## Decisions
[[D-092 The engine runs in the visitor's browser|D-092]] · [[D-093 Crypto only, markets from Binance's list|D-093]] · [[D-094 Direct connections, consent first, new legal model|D-094]] · [[D-095 Ticker search instead of a drop-down|D-095]]

## Findings
[[F-064 One Parquet file read gained columns from its folder names|F-064]] · [[F-065 Tabs defaulted to ES and to a source the browser does not have|F-065]] · [[F-066 A slow load left the previous coin's prices under the new coin's name|F-066]] · [[F-067 Clearing site data could not delete the engine's database|F-067]] · [[F-068 Crypto daily bars were a day early and the forming day counted as complete|F-068]]
