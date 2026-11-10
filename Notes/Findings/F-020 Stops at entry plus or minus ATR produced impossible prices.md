---
id: F-020
found: 2026-11-10
area: backtest
tags: [finding]
---

# F-020: Stops at entry plus or minus ATR produced impossible prices

Index: [[Findings]]

> **In plain words:** Some pretend exits happened at prices that can't exist on the real exchange. Prices are now rounded to real, slightly worse, levels.

**What:** A protective stop at entry minus 2 x ATR landed at prices like 7779.2857, but ES only trades in 0.25 steps.

**Why it matters:** Fills at impossible prices make results subtly wrong. Stops and order levels are now snapped to the tick grid in the pessimistic direction.

**Evidence:** Exported CSV from `scripts/run_backtest.py`, 2026-11-10; all 72 trades on the grid afterwards.

**Related:** [[D-030 Fill rules]]
