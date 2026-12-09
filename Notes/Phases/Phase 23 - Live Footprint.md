---
tags: [phase]
phase: 23
---

# Phase 23 - Live Footprint

Up: [[Index]] · Decision: [[D-109 Live footprint|D-109]] · Session: [[2026-12-08 S25 Live footprint]] · Plain English: [[PE-39 Live footprint]]

> **In plain words:** footprint candles update with each trade in live mode.

Branch `phase-23-live-footprint`, built on `phase-22-pro-tools`.

## Verification
- `run.py test`: 594 Python and 154 frontend tests passed (6 new: browser merge equals the Python footprint, split anywhere gives the same result, join by id and by time, Binance message parsing, missed-trade detection).
- `pyodide_tests.mjs`: 593 passed, 1 skipped.
- Browser check, start-up plus footprint sections only, against live Binance (2026-12-08): all 31 checks passed, including the 2 new ones: the trade count grew from 12,390 to 13,171 in 8 s with the badge on "Live trades", and the hovered bar stayed shown through live updates. Screenshot looked at.
- Found and fixed by the tests: the previous candle stayed "forming" when the next one began without new trades in it.
- Full browser check not rerun (it stops in the Optimize section for an external reason, see [[Phase 22 - Pro Chart Tools]]).

## Limits
- Live candles stay approximate (merged fills), as before.
- The freshness badge shows the time of the last server reload (at most about 2 minutes old), not of the last streamed trade.
- Leaving the page stops the stream; coming back reloads.
- Not checked on phones, Firefox or Safari.
