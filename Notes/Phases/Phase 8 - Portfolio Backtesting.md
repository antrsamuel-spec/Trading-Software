---
tags: [phase]
phase: 8
---

# Phase 8 - Portfolio Backtesting

Up: [[Index]] · Session: [[2026-11-11 S9 Phase 8 build]] · Verification: [[2026-11-11 S9 Verification]]

> **In plain words:** several strategies and markets together, with shared money.

## What works (verified)
- Up to 10 legs: any strategy (built-in, order flow, builder) on any market
- Equal, custom and inverse-volatility weighting; capital setting
- Combined daily equity and drawdown, contributions, correlation matrix, drawdown reduction from diversification
- PSR, Sharpe range and cost stress for the whole portfolio
- Save / load / delete; "Add to portfolio" from Backtest

## Limits
- Fractional allocation (weights scale P&L, not whole contracts)
- Daily resolution only; no intraday interaction between legs (e.g. shared margin calls)
- Inverse-volatility weights are in-sample
- Legs with different date windows are combined over the union of their days
