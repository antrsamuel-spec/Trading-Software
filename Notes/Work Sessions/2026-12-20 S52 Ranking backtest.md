---
tags: [session]
date: 2026-12-20
---

# 2026-12-20 S52 Ranking backtest

Up: [[Index]] · Phase: [[Phase 49 - Ranking Backtest]] · Decision: [[D-135 Ranking backtest over the largest coins|D-135]] · Previous: [[2026-12-20 S51 Rule lock and trial counter]] · Plain English: [[PE-S52 Session 52 story]]

> **In plain words:** sort many coins by one number, buy the top, short the bottom, and see what would have happened.

- The calculation first took 12 s for the whole history. With plain number arrays it takes about 2.5 s, with identical results.
- The help text promised "about a minute" for one year. The live test took 157 s, so the text was corrected.
- Final check on the finished stack: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.
