---
id: D-050
date: 2026-11-10
status: active
tags: [decision, phase-4]
---

# D-050: Backtest in numbered steps, hand-over to the optimizer

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 4 - Charts, Risk and Gamma]]

> **In plain words:** The Backtest and Optimize tabs are laid out as numbered steps, and one button sends a backtest's whole setup to the optimizer.

**Decision:** Backtest: 1 Strategy, 2 Market and data, 3 Risk management, 4 Fees and slippage, 5 Run, then Results. Optimize: 1 Strategy and market, 2 Risk/fees, 3 Settings to vary, 4 Method and run. 'Optimize this setup ->' copies strategy, market, risk and costs, and fills the grid with x0.75 / x1 / x1.25 of each setting.

**Why:** Owner request: the optimizer should depend on the backtester, and the order of steps should be obvious.
