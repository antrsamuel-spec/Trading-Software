---
id: F-111
found: 2026-12-25
area: data
tags: [finding]
---

# F-111: Prices before a share split were not converted

Index: [[Findings]] · Phase: [[Phase 59 - Every Market]] · Solved by: [[D-146 Splits and payments count everywhere|D-146]]

> **In plain words:** when a company turns one share into eight, the price falls to an eighth and nobody loses anything. Binance leaves its old candles as they were, so a chart shows a crash that never happened.

**What:** Binance pauses the contract, multiplies positions and divides the price, but old candles, trades, open interest and depth stay on the old scale. Sandisk (20 November 2026) falls from 737 to 92 between two candles. An average, a breakout or a stop across that point is nonsense.

**Found:** six splits in 2026 (CRWD 4 for 1, KORU 20 for 1, BITO 1 for 2, SNDK 8 for 1, SNXX 1 for 8, CYPH 1 for 10), by searching all contracts for a pause with a jump by a whole number (`scripts/find_splits.py`). Five were confirmed by an announcement; for SNXX the only announcement found is that of another platform.

**Fixed:** everything older than a split is converted when it is read: charts, tables, order flow, positioning, tests. `DES` names the split and a test says so in its warnings.

**Evidence:** `tests/test_splits.py` (18 tests) and `everyMarket.test.ts`; the browser and the Python engine use the same rules.
