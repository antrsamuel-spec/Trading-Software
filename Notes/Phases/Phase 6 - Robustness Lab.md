---
tags: [phase]
phase: 6
---

# Phase 6 - Robustness Lab

Up: [[Index]] · Session: [[2026-11-11 S7 Phase 6 build]] · Verification: [[2026-11-11 S7 Verification]]

> **In plain words:** tools that check whether a good backtest is skill, luck, or fragile.

## What works (verified)
- Trade reshuffle (drawdown spread), trade bootstrap (P&L spread, chance of loss), daily bootstrap (Sharpe range)
- Probabilistic and deflated Sharpe ratio; trial count and spread passed on from the optimizer
- Cost stress at x2 and x3; stability heatmap for two varied settings
- Works for every strategy, including order-flow ones and the risk layer; seeded and repeatable

## Limits
- Bootstrap treats trades and days as independent; streaky strategies look safer than they are
- Deflation is only as honest as the number of settings entered
- Sharpe tests need at least 5 days; meaningful results need months
- No walk-forward heatmap (split mode only)
