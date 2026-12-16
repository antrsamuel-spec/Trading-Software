---
id: F-085
found: 2026-12-16
area: prices
tags: [finding]
---

# F-085: Coins with tiny prices showed zero

Index: [[Findings]] · Phase: [[Phase 43 - Screener, Notes and Files]]

> **In plain words:** about 30 coins with very small prices, such as 1000PEPE, showed a price of 0. Fixed everywhere.

**What:** the number of decimals is read from the market's smallest price step. JavaScript writes 0.0000001 as "1e-7". The code looked for a decimal point, found none and used no decimals. Price lists, the description page, alarms typed as a distance and parts of the charts were affected: 30 perpetuals on 16 December 2026. Backtests use the engine's own numbers and were not affected.

**Found by:** comparing the screener's saved table with an independent calculation.

**Fix / consequence:** the power is counted (`pricePrecision` in `format.ts`).

**Evidence:** test "shows every decimal a market has"; browser check "a very small price shows its decimals" (0.0035380).
