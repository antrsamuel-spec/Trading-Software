---
tags: [session]
date: 2026-11-10
---

# 2026-11-10 S6 Phase 5 build

Up: [[Index]] · Plain English: [[PE-S6 Session 6 story]] · Phase: [[Phase 5 - Order-flow Strategies]]

> **In plain words:** higher commission estimate, then strategies that use order flow.

**Owner requests:** a reasonable, rather higher commission estimate ([[D-055 Commission estimate raised to $3.50 per side|D-055]]); Phase 5 = order-flow strategies (chosen from four options).

**Built:**
- `orderflow/features.py`: per-bar order-flow columns, stacked imbalances, day-by-day loader ([[D-057 Order-flow backtests use whole past days, at most 14|D-057]], [[D-058 Stacked imbalance definition|D-058]])
- `backtest/context.py`, `engine.py`: optional order-flow columns ([[D-056 Strategies can read order-flow columns|D-056]])
- `backtest/orderflow_strategies.py`: three examples ([[D-059 Three example order-flow strategies|D-059]])
- `backtest/lookahead.py`: order flow mirrored ([[F-033 The look-ahead check had to mirror order flow too|F-033]])
- API: order-flow loading for backtest and optimize, pinned re-runs ([[F-034 Re-run ignored the pinned window for order flow|F-034]]); commission warning ([[F-035 The commission warning still said placeholder|F-035]])
- UI: order-flow mode in the data selector (BTC/ETH, whole past days), note in step 2, default grids

**Not built:** gamma backtests ([[D-060 Gamma levels are not backtested|D-060]]).

**Branch:** `phase-5-orderflow-strategies`, built on `phase-4-charts-risk-gamma` (its pull request was not yet merged).

**Verification:** [[2026-11-10 S6 Verification]] · **Open items:** [[Needs Owner]]
