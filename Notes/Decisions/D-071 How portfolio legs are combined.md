---
id: D-071
date: 2026-11-11
status: active
tags: [decision, phase-8]
---

# D-071: How portfolio legs are combined

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 8 - Portfolio Backtesting]]

> **In plain words:** Each strategy is tested on its own, then their daily profits are added up using your weights.

**Decision:** Each leg runs as a normal backtest with the full capital; its profit path is scaled by its weight (fractional allocation, an approximation stated in every result). Legs are combined per UTC calendar day, carried forward on days a leg has no bars; days with no bars in any leg are dropped. Sharpe uses 252 periods if every leg is a CME instrument, else 365. Weighting: equal, custom (scaled to 100%), or inverse volatility of daily P&L, labelled in-sample.

**Why:** CME and crypto trade on different calendars; a daily UTC grid is the simplest honest common ground.
