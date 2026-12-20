---
tags: [phase]
phase: 50
---

# Phase 50 - Spot and Perpetual Backtest

Up: [[Index]] · Decision: [[D-136 Spot and perpetual as one position|D-136]] · Session: [[2026-12-20 S53 Spot and perpetual]] · Plain English: [[PE-67 Being paid to hold, and how it can fail]]

> **In plain words:** test a hedged trade with its real weak point, the margin.

Branch `phase-50-two-legs`.

## What was added
- **Form:** coin, always or by funding level, leverage of the short, refill, maintenance margin, fees for both legs.
- **Result:** the parts of the profit, the lowest margin of every day, how close it came to being closed, events, and years.
- **Code:** `src/tradinglab/backtest/two_legs.py`, `two_legs_data.py`, `src/tradinglab/api/two_leg_routes.py`, `TwoLegBacktest.tsx`.
- **Academy:** [[AC Q8.2 Carry - being paid to hold|Q8.2]], [[AC Q8.5 Two legs, one position - spot plus perpetual|Q8.5]], [[AC Q8.6 A margin and liquidation simulator|Q8.6]] and three older lessons.

## Verification
- 11 own tests, among them forced closing, refilling and parts that add up.
- Recalculated separately from Binance's raw payments and prices (BTC, one year, 2x): funding $195.46 by hand, $194.80 in the app. The app buys slightly less, because the fees come out of the capital.
- Live in the browser: one year of BTC took 55 s the first time.
- The four phases 48 to 51 build on each other. The full browser check ran once on the finished stack (branch `phase-51-local-history`), which contains this phase: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.

## Limits
- Not simulated: an exchange failure, blocked withdrawals, and an exchange closing a winning short to cover others' losses. The result says so.
- One maintenance margin for all sizes; real exchanges ask for more on large positions.
- A smooth curve gives a high Sharpe ratio that ignores rare, large losses.
