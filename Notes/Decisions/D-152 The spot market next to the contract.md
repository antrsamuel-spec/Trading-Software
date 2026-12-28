---
id: D-152
date: 2026-12-27
status: active
tags: [decision, data, legal]
---

# D-152: The spot market next to the contract

Index: [[DECISIONS]] · Plain English: [[PE-78 Looking outside the chart]] · Phase: [[Phase 61 - Outside Numbers]] · Legal: [[LT 08 Data sources]]

> **In plain words:** the app now also reads the market where the coin itself is bought, and can say how far the bet on the coin is above or below it, and how much of the trading happens in the coin itself.

**Source:** Binance's public market-data address for spot candles (`data-api.binance.vision`). Same company as the contracts, another address.

| Measure | Says |
|---|---|
| Contract above spot (%) | which side is more eager |
| The same against its own past (z) | whether that is unusual |
| Spot's share of all trading | whether the coin itself or the bet is traded |
| Share of spot trading started by buyers | who is pushing |

| Choice | Why |
|---|---|
| Only markets that Binance trades | Both sides must come from the same place |
| Shares, metals and some coins say "no spot market" | They have none |
| Contracts on 1,000 or 1,000,000 coins are converted | 1000PEPE is PEPE a thousand times |
