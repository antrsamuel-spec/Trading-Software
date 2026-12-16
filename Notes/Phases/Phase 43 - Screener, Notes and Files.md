---
tags: [phase]
phase: 43
---

# Phase 43 - Screener, Notes and Files

Up: [[Index]] · Decision: [[D-128 Screener, news search, notes and files|D-128]] · Session: [[2026-12-16 S45 Screener, notes and files]] · Plain English: [[PE-59 Find, note and keep]]

> **In plain words:** find markets, search the news, write notes, and keep a copy of everything. The last planned phase of the terminal.

Branch `phase-43-screener-notes-export`, built on `main`.

## What changed
- **EQS:** up to eight conditions out of 18 numbers, a sector, sorting; screens can be kept; the answer can become a watchlist.
- **N:** `"a phrase"`, `OR`, `-without`, `from:reuters`; Look further back; Alert me.
- **NOTE:** notes per market or in general, price then and since, search, edit.
- **⤓ in every panel:** table as CSV, copy for a spreadsheet, the panel as a picture. With source and time.
- **SAVE:** settings, lists, notes, alarms, drawings, positions, strategies and portfolios in one file, and back.
- **Academy:** lessons "Finding markets with a screener" (2.13) and "Notes, files and a copy of everything" (4.12); news and terminal lessons updated.
- **Code:** `terminal/screen.ts`, `notes.ts`, `export.ts`, `backup.ts`, `live/dailyStore.ts`, `news/search.ts` and three screens.

## Verification
- **Screener against an independent calculation** (Python, exchange's candles, none of the app's code): 200 rows of 108 markets, twelve of the numbers (changes over 7, 30, 90 and 365 days, distance from high, low and both averages, RSI, volatility, correlation, beta). Largest difference 0.005 percentage points, from rounding in the file. Volume against usual was covered by unit tests only.
- **Unit tests:** 290 frontend tests passed (19 new); the Python code did not change, its tests pass.
- **Full `ui_check.mjs`:** 449 of 449 passed on the final code, no browser errors. US figures were not checked: the 25 daily questions of the US statistics bureau were used up.
- **Looked at:** screenshots in the dark and the light theme, and the saved pictures. Found this way: [[F-084 The command line dropped words of a search|F-084]]. The independent calculation found [[F-085 Coins with tiny prices showed zero|F-085]].

## Limits
- Coins taken off the exchange are not in the screener (survivorship bias); the lesson says so.
- How far the news go back depends on how much a newsroom posts. Only 15 newsrooms are covered.
- Alerts and alarms work only while the page is open.
- Pictures tested with Chrome on Windows only. Safari may refuse them; the app then says so.
- The file of SAVE is not encrypted.

## What still separates this from a professional terminal
1. **Needs paid or licensed data:** stocks, bonds, company figures and estimates, a newsroom, order flow of other markets.
2. **Not planned:** orders, a chat between users.
3. **Possible with free data, not built:** several crypto exchanges side by side, liquidations, longer history of open interest, on-chain figures, alerts while the page is closed (needs a server), screens over past dates.
4. **Needs people:** a check of the maths by a quant, a lawyer for public use, tests in other browsers.
