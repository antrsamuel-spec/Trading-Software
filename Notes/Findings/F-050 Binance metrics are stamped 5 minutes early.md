---
id: F-050
found: 2026-11-11
area: look-ahead
tags: [finding, phase-9]
---

# F-050: Binance metrics are stamped 5 minutes early

Index: [[Findings]] · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** Each row of Binance's daily positioning files is labelled 5 minutes before the information it contains existed.

**What:** Comparing a day's file with the live endpoints: a row stamped 12:00 holds the open interest and long/short ratios the live data stamps 12:05 (100% of 112 rows per column) and the taker volume of 12:00-12:05. Using the stamp as the publication time would have leaked 5 minutes of the future into every backtest.

**Fix / consequence:** known_at = stamp + 5 minutes for every metrics column; verify_alt_data.py checks it daily-file vs live (100% match) and that real bars show 0 leaks.

**Evidence:** Phase 9 build and verification, 2026-11-11.

**Later (2026-12-20):** true only for the files of 1 October to 15 November 2026, see [[F-091 Binance stamped its statistics early for six weeks|F-091]].
