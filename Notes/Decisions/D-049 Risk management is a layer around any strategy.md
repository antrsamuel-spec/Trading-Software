---
id: D-049
date: 2026-11-10
status: active
tags: [decision, phase-4]
---

# D-049: Risk management is a layer around any strategy

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 4 - Charts, Risk and Gamma]]

> **In plain words:** Stops, profit targets and position sizing can be switched on for any strategy without changing the strategy itself.

**Decision:** `backtest/risk.py` wraps the chosen strategy (`RiskManaged`). Options: stop (strategy's own, none, points, ATR multiple, percent), target (none, R multiple of the stop, points), sizing (fixed or risk % of equity), maximum bars in a trade, daily loss limit. Orders still go through the same engine, so fills, costs and the look-ahead guard are unchanged. Sizing that rounds below one unit skips the trade and the result says so.

**Why:** Owner request. A wrapper means every current and future strategy gets the same rules, tested once.
