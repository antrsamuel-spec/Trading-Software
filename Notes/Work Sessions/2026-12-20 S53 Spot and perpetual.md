---
tags: [session]
date: 2026-12-20
---

# 2026-12-20 S53 Spot and perpetual

Up: [[Index]] · Phase: [[Phase 50 - Spot and Perpetual Backtest]] · Decision: [[D-136 Spot and perpetual as one position|D-136]] · Previous: [[2026-12-20 S52 Ranking backtest]] · Plain English: [[PE-S53 Session 53 story]]

> **In plain words:** test a hedged trade with its real weak point, the margin.

- A text under the result said that forced closing was not part of the test. It is: what is missing is an exchange closing winning positions to cover others' losses. Corrected.
- One of the tests had a wrong expectation (exactly 0 % is not "below 0"); the test was changed, not the calculation.
- Final check on the finished stack: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.
