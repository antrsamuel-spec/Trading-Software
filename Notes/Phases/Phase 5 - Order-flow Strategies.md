---
tags: [phase]
phase: 5
---

# Phase 5 - Order-flow Strategies

Up: [[Index]] · Session: [[2026-11-10 S6 Phase 5 build]] · Verification: [[2026-11-10 S6 Verification]]

> **In plain words:** backtest strategies that use who was buying and selling, on Bitcoin and Ethereum.

## What works (verified)
- Order-flow columns per bar from exact Binance trade files (BTC, ETH), 1 to 14 whole past days
- Three example strategies; risk layer, fees, optimizer and walk-forward all work with them
- Look-ahead guard covers order-flow columns, with a negative control
- Re-run on the same data repeats exactly

## Limits
- No order flow for ES/NQ/YM/RTY (no free trade data)
- Today is never included (exact file published next day)
- At most 14 days per test; long histories need many downloads (~20 MB per BTC day)
- Imbalance ratio fixed at 3x
- Gamma levels cannot be backtested ([[D-060 Gamma levels are not backtested|D-060]])
