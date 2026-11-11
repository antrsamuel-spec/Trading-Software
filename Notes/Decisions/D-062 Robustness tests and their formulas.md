---
id: D-062
date: 2026-11-11
status: active
tags: [decision, phase-6]
---

# D-062: Robustness tests and their formulas

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 6 - Robustness Lab]]

> **In plain words:** The app now checks whether a backtest result looks like skill, luck, or something fragile.

**Decision:** `backtest/robustness.py`: trade-order reshuffle (drawdown spread), trade bootstrap (P&L spread, chance of loss), daily-return bootstrap (90% Sharpe range), probabilistic Sharpe ratio (Bailey & Lopez de Prado 2012), deflated Sharpe ratio (2014), and cost stress (fees/slippage x2, x3). Formulas are in the module docstring; the luck benchmark reproduces the paper's ~2.53 for 100 trials.

**Why:** Owner chose the Robustness lab as Phase 6; these are the standard quant checks against overfitting.
