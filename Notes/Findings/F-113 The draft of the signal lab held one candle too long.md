---
id: F-113
found: 2026-12-25
area: builder
tags: [finding]
---

# F-113: The draft of the signal lab held one candle too long

Index: [[Findings]] · Phase: [[Phase 60 - Edge Lab]] · Solved by: [[D-147 One condition, every case|D-147]] · Reference: [[Fill Rules]]

> **In plain words:** the signal lab measured what happens within 12 candles. The strategy it drafted from that held for 13. Now both hold for 12.

**What:** "Close after N candles" is decided when N candles are over, and the order fills at the next opening. A position with this rule lasts N + 1 openings. The draft copied the measured time into N.

**Found** by comparing every case of the new laboratory with the trades of a backtest. They did not end at the same candle.

**Fixed:** `holdFor()` in `frontend/src/builder.ts`, used by both laboratories. For a holding time of one candle, where the rule cannot work, the draft closes with a condition that is always true. Strategies saved earlier are not changed.

**Evidence:** `test_the_cases_are_the_trades_of_a_backtest` (Python), `lab.test.ts` and `research.test.ts` (interface), and a check in the browser that counts both.
