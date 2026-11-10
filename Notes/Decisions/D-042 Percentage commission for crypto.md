---
id: D-042
date: 2026-11-10
status: active
tags: [decision]
---

# D-042: Percentage commission for crypto

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Crypto fees are a percentage of the trade's value, so the backtester now charges them that way.

**Decision:** Each instrument chooses a commission model: `per_contract` (CME, dollars per contract per side) or `percent` (crypto, a rate times the fill's dollar value). The BTC/ETH default is 0.05% per side, Binance's standard taker rate, marked as a placeholder. The Backtest tab shows a % field for crypto. Engine version 1.1.0.

**Why:** Exchanges charge crypto fees as a percentage. A flat per-contract fee would be wildly wrong: 0.05% of a $73,000 Bitcoin is about $36.

**Notes:** Trade commission now records the entry fee actually paid plus the exit fee, rather than doubling one fixed figure.
