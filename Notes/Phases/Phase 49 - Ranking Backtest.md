---
tags: [phase]
phase: 49
---

# Phase 49 - Ranking Backtest

Up: [[Index]] · Decision: [[D-135 Ranking backtest over the largest coins|D-135]] · Session: [[2026-12-20 S52 Ranking backtest]] · Plain English: [[PE-66 Testing a list instead of one coin]]

> **In plain words:** sort many coins by one number, buy the top, short the bottom, and see what would have happened.

Branch `phase-49-ranking-backtest`.

## What was added
- **Sort by:** past return, funding and further scores; or the other way round. Both sides, or only one.
- **Result:** profit split into bought coins, shorted coins, funding and costs; both halves of the period; market exposure; the same coins just held; a table per year, per coin and per rebalancing.
- **Code:** `src/tradinglab/backtest/ranking.py`, `ranking_data.py`, `src/tradinglab/data/history.py` (local files that only grow), `RankingBacktest.tsx`, `BacktestModes.tsx`.
- **Academy:** [[AC Q8.3 Momentum - winners against losers|Q8.3]] and [[AC Q8.4 Many small bets - ranking the top coins|Q8.4]] use the tool.

## Verification
- 13 own tests with prepared prices, among them: coins that stop trading, no look-ahead, and all parts add up to the profit.
- Compared with the separate study script on real data, 2021 to 2026: momentum Sharpe 0.88 here and 0.96 there, carry 0.63 and 0.67. The study reckons in weeks, the app in days, so equal numbers were not expected; the order and size agree.
- Live in the browser: one year with 263 coins took 157 s the first time and 1.6 s the second time.
- The four phases 48 to 51 build on each other. The full browser check ran once on the finished stack (branch `phase-51-local-history`), which contains this phase: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.

## Limits
- Short positions are assumed to stay open. In reality small coins can be squeezed, or the exchange can close them.
- One slippage for all coins. Small coins cost more.
- The list of coins ends with the month in which the file was made; `scripts/ranking_universe.py` renews it.
- The whole history since 2020 was not timed in the browser.
