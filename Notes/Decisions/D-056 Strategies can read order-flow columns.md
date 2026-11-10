---
id: D-056
date: 2026-11-10
status: active
tags: [decision, phase-5]
---

# D-056: Strategies can read order-flow columns

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 5 - Order-flow Strategies]]

> **In plain words:** Strategies can now look at who was buying and selling aggressively in each bar, not just the price.

**Decision:** In order-flow backtests each bar also carries buy_volume, sell_volume, delta, cum_delta, poc, buy_stack and sell_stack. The engine hands them to the strategy through the same read-only, current-bar-only view as prices. A strategy declares `needs_orderflow = True`; asking for these columns without order-flow data gives a clear error.

**Why:** Owner chose order-flow strategies as Phase 5. Reusing the existing view keeps the look-ahead protection.
