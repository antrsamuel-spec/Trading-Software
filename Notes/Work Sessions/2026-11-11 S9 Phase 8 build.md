---
tags: [session]
date: 2026-11-11
---

# 2026-11-11 S9 Phase 8 build

Up: [[Index]] · Plain English: [[PE-S9 Session 9 story]] · Phase: [[Phase 8 - Portfolio Backtesting]]

> **In plain words:** combine strategies and markets into a portfolio and see whether they help each other.

**Owner request:** Phase 8 = portfolio backtesting (chosen from four options).

**Built:**
- `backtest/portfolio.py`: combination maths ([[D-071 How portfolio legs are combined|D-071]])
- `api/portfolio_routes.py`, `portfolio_store.py`: run, robustness, save/load/delete ([[D-072 Builder strategies keep their own risk settings in a portfolio|D-072]], [[D-073 Portfolio robustness and saved portfolios|D-073]])
- Portfolio tab (legs, weighting, run and save, results with correlation and diversification); "Add to portfolio" in Backtest

**Problems found:** [[F-040 A test read the real strategies folder|F-040]], [[F-041 Second Add to portfolio replaced the first leg|F-041]]

**Branch:** `phase-8-portfolio`, on top of `phase-7-strategy-builder`.

**Verification:** [[2026-11-11 S9 Verification]] · **Open items:** [[Needs Owner]]
