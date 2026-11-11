---
tags: [session]
date: 2026-11-11
---

# 2026-11-11 S8 Phase 7 build

Up: [[Index]] · Plain English: [[PE-S8 Session 8 story]] · Phase: [[Phase 7 - Strategy Builder]]

> **In plain words:** a no-code strategy builder with a large indicator catalogue, saving, backtesting and optimizing.

**Owner request (verbatim intent):** own strategy builder; hundreds of options in combo boxes, specified for quant-style building; clear sections per strategy stage with the right parameters; unlimited parameters; save; backtest and optimize directly.

**Built:**
- `builder/indicators.py`: 122 causal indicators, 162 choices ([[D-070 Indicator catalogue rules|D-070]], [[Indicator Catalogue]])
- `builder/spec.py`: definition format, validation, optimizable settings ([[D-068 Strategy definition format - stages, rules, operands|D-068]])
- `builder/strategy.py`: rule evaluation, trailing stop, entries per day; engine `prepare` hook ([[D-066 Builder indicators are precomputed, guarded by two checks|D-066]])
- `builder/store.py`, `/api/builder/*`: save, load, delete ([[D-067 Saved strategies live in the project's strategies folder|D-067]])
- Automatic look-ahead check on every builder backtest, shown in the results
- UI: Builder tab (8 stages, searchable combo boxes, per-indicator settings, bars ago, multiplier), hand-over to Backtest and Optimize ([[D-069 Optimizing a builder strategy starts with two settings varied|D-069]])
- Two example strategies in `strategies/`

**Problems found:** [[F-037 Supertrend could read the last bar at the start|F-037]], [[F-038 RSI counted the first bar as no change|F-038]], [[F-039 Pandas returned read-only arrays|F-039]]

**Branch:** `phase-7-strategy-builder`, on top of `phase-6-robustness-lab`.

**Verification:** [[2026-11-11 S8 Verification]] · **Open items:** [[Needs Owner]]
