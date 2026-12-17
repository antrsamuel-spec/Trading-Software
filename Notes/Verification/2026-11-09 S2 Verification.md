---
tags: [verification]
date: 2026-11-09
---

# 2026-11-09 S2 Verification

Up: [[2026-11-09 S2 Improvements]]. Everything here was run in a separate `TRADING_HOME`, not the owner's environment.

> **In plain words:** the checks after the first round of improvements.

## Results

| Check | Result |
|---|---|
| `python run.py test` | 156 passed, **no warnings** |
| `ui_check.mjs` in headless Edge | 24/24, including the new shading pixel check |
| `smoke_live.py` (Yahoo) | All passed; 1h staleness 53.7 min on completed bars only |
| Hourly chart with provisional bar | Staleness 15 min at the same moment |
| `find_yahoo_rolls.py ES NQ` | Both rolls at 2026-09-14 15:00 UTC: +67.5 and +294.0 points |
| `databento_check.py` without a key | Clear message, exit code 1 |

## Can the new tests fail?

| Deliberate break | Tests that failed |
|---|---|
| Holiday early close ignored | 6 |
| Closed holiday treated as open | 3 |
| CME trade date ignored | 2 |
| Chart-side holiday handling skipped | 3 |
| Thanksgiving row moved a week | 7 |
| Provisional bar includes earlier bars | 1 (after adding a test; it first survived) |
| Provisional bar ignored for "data as of" | 1 |
| Gap report counts closed time | 1 |
| Expired leading contract kept | 1 |

## Problems found by looking, not by checks

- Shading painted nothing ([[F-008 logicalToCoordinate returns 0 for fractional positions]]). Found in screenshots; a pixel check now guards it.
- The roll finder missed ESZ26 because of Yahoo's moving newest bar. Fixed.

## Screenshots

![[2026-11-09-s2-solid-shading.png]]

![[2026-11-09-s2-yahoo-roll-marker.png]]

![[2026-11-09-s2-provisional-1h.png]]

## Not verified

Databento against the real API; back-adjustment on real data (possible after the 2026-12-14 roll); holiday rows against CME; how the shared environment rebuilds after the owner restarts.
