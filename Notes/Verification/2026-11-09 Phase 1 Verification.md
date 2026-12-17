---
tags: [verification]
phase: 1
date: 2026-11-09
---

# Phase 1 Verification, 2026-11-09

Up: [[Phase 1 - Data and Charting]]. Later checks: [[2026-11-09 S2 Verification]]. Everything here was actually run on this date. Yahoo figures depend on the market at that moment.

> **In plain words:** the proof for the first part: what was run and what came out.

## Unit tests

`python run.py test`, after rebuilding the environment from `requirements.txt`:

```
128 passed, 1 warning
```

The warning is Starlette's deprecation of `httpx` in its test client ([[DECISIONS]] D-013).

## Can the tests fail?

Each row deliberately broke the code in a throwaway copy, then ran the full suite.

| Deliberate break | Tests that failed |
|---|---|
| No roll adjustment | 4 |
| Adjustment not cumulative | 1 |
| Provisional row kept | 2 |
| Empty response recorded as a real empty day | 2 |
| Stale threshold off by one | 1 |
| Freshness measured against wall clock | 2 |
| RTH opens 09:30 | 2 |
| Old Thursday roll rule | 7 |
| Sessions ignore daylight saving | 6 |

All 9 were caught.

## Live Yahoo check

`scripts/smoke_live.py` at 2026-11-09T21:20:12Z, using a throwaway cache:

```
 1m: PASS rows=19006 first=2026-10-20 22:00 last=2026-11-09 21:09 provider_calls_on_second_request=0 staleness=10.3min
 5m: PASS rows=11239 first=2026-09-13 22:10 last=2026-11-09 21:05 provider_calls_on_second_request=0 staleness=10.3min
15m: PASS rows=3768  first=2026-09-13 22:00 last=2026-11-09 20:45 provider_calls_on_second_request=0 staleness=20.3min
 1h: PASS rows=10992 first=2024-12-09 23:00 last=2026-11-09 20:00 provider_calls_on_second_request=0 staleness=20.4min
limit: PASS "yfinance cannot serve 1m bars for ES=F from 2026-09-25: its history for this interval starts at 2026-10-11 ..."
```

## Served data vs an independent download

`scripts/verify_against_provider.py` compares API output with a direct Yahoo download, and recomputes sessions by hand:

```
 5m: PASS compared=1345 ohlcv_mismatches=0 session_errors=0 absent_from_direct_download=0
15m: PASS compared=452  ohlcv_mismatches=0 session_errors=0 absent_from_direct_download=0
 1h: PASS compared=114  ohlcv_mismatches=0 session_errors=0 absent_from_direct_download=0
```

## Browser check

`scripts/ui_check.mjs` in headless Edge: 19 of 19 passed.

| Check | Evidence |
|---|---|
| Page loads, data arrives | PASS |
| Badge shows data-as-of and staleness | `FRESH · data as of 2026-11-09 15:10 CST · staleness 12 min · market open` |
| OHLCV readout | `O 7574.75 H 7576.75 L 7573.25 C 7574.75 V 7,187` |
| Price and volume panes; attribution | PASS |
| Continuity disclosure | "NOT back-adjusted" shown |
| Crosshair updates readout | PASS |
| Wheel zoom and drag pan | PASS |
| Timeframes 1m, 15m, 1h, 5m | All PASS; returning to 5m used 21/21 days from cache, 0 provider calls |
| Symbol switch to NQ | PASS |
| Time zone switch | `15:05 CST` became `21:05 UTC` |
| Databento disabled without key | Shows how to fix it |
| Stale warning | Red badge and banner; real server rule, old `as_of` injected |
| Failed load | Chart cleared, `NO DATA`, error shown; failure simulated in page |
| No JavaScript errors | PASS |

![[2026-11-09-phase1-02-crosshair.png]]

![[2026-11-09-phase1-06-stale-warning.png]]

![[2026-11-09-phase1-07-error-state.png]]

## Not verified

- Databento against its real API.
- Back-adjustment on real contract data.
- CME's own roll page.
- Automatic browser opening.
- Behaviour during a real exchange holiday.
