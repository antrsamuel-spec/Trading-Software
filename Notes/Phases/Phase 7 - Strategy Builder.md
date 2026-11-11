---
tags: [phase]
phase: 7
---

# Phase 7 - Strategy Builder

Up: [[Index]] · Session: [[2026-11-11 S8 Phase 7 build]] · Verification: [[2026-11-11 S8 Verification]]

> **In plain words:** build, save, backtest and optimize your own strategies without code.

## What works (verified)
- 122 indicators / 162 choices in searchable combo boxes; 12 operators; unlimited rules per stage
- 8 stages: filters, long entry, short entry, exit rules, stops/targets/trailing, sizing, risk limits, save and test
- Save / load / duplicate / delete; files in `strategies/`
- Backtest, optimize (any number, e.g. `le1.right`), robustness; automatic look-ahead check
- Order-flow indicators for BTC/ETH (switches the market automatically)

## Limits
- Rules compare indicator values; no custom formulas or arithmetic between two indicators beyond the multiplier
- One position at a time per strategy (no scaling in)
- The optimizer still caps a run at 60 combinations
- Indicators use fixed formulas (see [[D-070 Indicator catalogue rules|D-070]]); values may differ slightly from other charting tools' variants
