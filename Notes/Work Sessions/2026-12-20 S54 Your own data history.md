---
tags: [session]
date: 2026-12-20
---

# 2026-12-20 S54 Your own data history

Up: [[Index]] · Phase: [[Phase 51 - Your Own Data History]] · Decision: [[D-137 Your own long history|D-137]] · Previous: [[2026-12-20 S53 Spot and perpetual]] · Plain English: [[PE-S54 Session 54 story]]

> **In plain words:** a copy of open interest and funding that grows while the app is open.

- Comparing the new history with live data showed differences of up to 1.6 %. The search for the reason led to [[F-091 Binance stamped its statistics early for six weeks|F-091]].
- The first version loaded one file after the other: about 50 minutes for one coin, estimated from 100 seconds. Now twelve days load together.
- [[F-089 A live footprint candle once lacked a tenth of its volume|F-089]] is explained: the check ignored the mark "incomplete".
- Final check on the finished stack: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.
