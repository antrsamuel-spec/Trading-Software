---
tags: [phase]
phase: 2
status: not-started
---

# Phase 2: Backtesting Engine

Up: [[Index]]. **Not started.** Waits for the owner's go-ahead after Phase 1 review.

## Scope, from the brief

- Bar-based, event-driven engine; strategies see only bars up to the current one.
- `on_bar(context)` interface with two labelled example strategies: moving average crossover, and breakout with ATR stop.
- Configurable commission, slippage (default 1 tick), and contract specs from config.
- Limit orders fill only when price trades through the level.
- Metrics, trade CSV, equity and drawdown charts, train/test and walk-forward tools.
- Parameter sweeps warn about overfitting and show in-sample beside out-of-sample.
- Tests for fills, slippage, commissions and the look-ahead guard, with metrics checked against hand calculations.

## Carry-over points

- Use `point_value` of $50 for ES. $12.50 is the tick value ([[DECISIONS]] D-014).
- Only completed bars reach the engine, by construction ([[DECISIONS]] D-006).
- Back-adjusted levels depend on later rolls ([[DECISIONS]] D-007). Strategies using point differences are unaffected; absolute levels and percentages are not.
- Yahoo's series is unadjusted, so a roll jump can look like a real price move in a backtest. Backtests need a warning or Databento data.
- `sessions.py` already gives RTH and trading day for session-aware strategies.
- Holidays are not modelled ([[DECISIONS]] D-009).
