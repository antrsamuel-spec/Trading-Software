---
id: F-091
found: 2026-12-20
area: look-ahead
tags: [finding]
---

# F-091: Binance stamped its statistics early for six weeks

Index: [[Findings]] · Phase: [[Phase 51 - Your Own Data History]] · Corrects: [[F-050 Binance metrics are stamped 5 minutes early|F-050]]

> **In plain words:** for six weeks in autumn 2026 the exchange wrote the time five minutes too early on its daily files. We had measured exactly then and thought it was always so.

**What:** dollar value divided by number of contracts gives the mark price at the moment of measurement. Compared with 1-minute mark prices:

| Daily files of | Time stamp |
|---|---|
| sample days from June 2021 to September 2026 | the moment of measurement |
| 1 October to 15 November 2026 | 5 minutes before the measurement |
| from 16 November 2026 | the moment of measurement |

The live statistics carried the moment of measurement on all days checked. They became visible about 1.5 to 3.5 minutes after the value was complete (a few observations).

**What was wrong:** values from files counted as known 5 minutes after the stamp: safe on normal days, without any margin in the six weeks. Live values counted as known at once, up to 3.5 minutes too early, and were 5 minutes apart from the files.

**Fix / consequence:** every value now counts as known 5 minutes after it was measured, whichever way it arrives. Files of the six weeks are loaded again. Results with open interest, long/short ratios or the taker ratio can change slightly for times since 1 October 2026. The lessons and `CLAUDE.md` were corrected.

**Found by:** comparing the new local history with live values (up to 1.6 % apart).

**Limits:** sample days of BTC (monthly) and SOL (a few), not every day of every coin. In early 2022 the files have no taker ratio on the days looked at.

**Evidence:** `scripts/verify_alt_data.py`: 9 of 9, 288 of 288 rows equal in all six series, 2026-12-20; tests in `tests/test_altdata.py`.
