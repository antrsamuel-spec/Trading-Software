---
id: D-032
date: 2026-11-10
status: active
tags: [decision]
---

# D-032: Metric definitions

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Every number on the results page has one exact, written-down meaning, checked against sums done by hand.

**Decision:** Net P&L is final equity minus starting capital. Win = net P&L > 0, so break-even counts as not winning. Profit factor = wins / |losses|, shown as n/a with no losing trades. Max drawdown is peak-to-trough on bar-close equity. Sharpe = mean / sample stdev of CME-trading-day returns x sqrt(252), risk-free 0. Time in market is the share of bars closing with a position.

**Why:** The brief asks for the annualization assumption to be stated. Each formula is checked against hand-worked numbers in `tests/test_metrics.py`.

**Notes:** Sharpe is unreliable over a few weeks of data; it is shown, not recommended as a judge.
