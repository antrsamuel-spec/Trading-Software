---
tags: [phase]
phase: 51
---

# Phase 51 - Your Own Data History

Up: [[Index]] · Decision: [[D-137 Your own long history|D-137]] · Session: [[2026-12-20 S54 Your own data history]] · Plain English: [[PE-68 Keeping what may disappear]]

> **In plain words:** a copy of open interest and funding that grows while the app is open.

Branch `phase-51-local-history`.

## What was added
- **HIST:** keep or delete a coin, two charts over all years, gaps, values the source changed later, CSV files.
- **Tests:** rules with open interest on candles of 1 hour or longer use the kept history and can then reach back up to six years.
- **Timing of positioning data:** corrected, see [[F-091 Binance stamped its statistics early for six weeks|F-091]]. Results with open interest, long/short ratios or the taker ratio between 1 October 2026 and today can change slightly.
- **Code:** `src/tradinglab/altdata/archive.py`, `src/tradinglab/api/history_routes.py`, `HistoryScreen.tsx`; several files are downloaded at the same time (`binance_http.prefetch`).
- **Academy and legal texts:** [[AC Q8.7 Locked rules and a counter that cannot forget|Q8.7]], lessons 2.8, 5.8, 2.4 and 6.6, the storage page.

## Verification
- `python run.py test`: 870 Python and 317 frontend tests passed. The Python tests inside the browser's engine: 869 passed, 1 skipped.
- `scripts/verify_alt_data.py` on live data: 9 of 9, files and live values equal in 288 of 288 rows for all six series.
- Live in the browser: the whole history of SOL (from December 2021) took about 3.5 minutes; the engine answered other requests in 6 to 138 ms meanwhile.
- The four phases 48 to 51 build on each other. The full browser check ran once on the finished stack (branch `phase-51-local-history`), which contains this phase: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.

## Limits
- The history lives in one browser. Deleting the browser's data deletes it; the CSV files are the copy.
- If the app stays closed for more than 30 days, the hole can only be filled while the exchange's public files exist.
- Files can only be compared with live values for the last 30 days. Older files were dated with mark prices on sample days, not on every day.
