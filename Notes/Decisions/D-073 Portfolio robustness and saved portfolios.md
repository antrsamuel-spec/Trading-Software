---
id: D-073
date: 2026-11-11
status: active
tags: [decision, phase-8]
---

# D-073: Portfolio robustness and saved portfolios

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 8 - Portfolio Backtesting]]

> **In plain words:** Portfolios get the same luck and cost tests as single strategies, and can be saved.

**Decision:** Portfolio results include the probabilistic and deflated Sharpe on daily portfolio returns, a 90% Sharpe range (bootstrap), and the cost stress scenarios (every leg re-run with x2 / x3 costs, recombined with the same weights). Portfolios are saved as JSON in `portfolios/` (TRADING_PORTFOLIOS_DIR overrides). Tests use temporary folders for strategies and portfolios (conftest).

**Why:** Diversification can hide fragility; the combination needs the same scrutiny as its parts.
