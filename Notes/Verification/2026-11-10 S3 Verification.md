---
tags: [verification]
date: 2026-11-10
phase: 2
---

# 2026-11-10 S3 Verification

Up: [[Phase 2 - Backtesting Engine]] · Session: [[2026-11-10 S3 Phase 2 build]] · Plain version: [[PE-12 How we check things work]]

> **In plain words:** the checks of the engine that tests strategies on past prices.

All runs used a separate `TRADING_HOME`, not the owner's environment.

## Results

| Check | Result |
|---|---|
| `python run.py test`: Python | 237 passed, no warnings |
| `python run.py test`: TypeScript `tsc --noEmit` (strict) | No errors |
| `python run.py test`: Vitest | 11 passed |
| `scripts/ui_check.mjs` in headless Edge | 33/33, including both strategies, re-run identical, CSV, optimize split and walk-forward, pixel check, no browser errors |
| `scripts/run_backtest.py --check-repro` (ES 15m, 45 days, breakout) | IDENTICAL across two runs; 72 trades, all on the 0.25 grid |

## Can the tests fail? (16 deliberate breaks)

| Break | Caught |
|---|---|
| Buy slippage sign flipped | Yes |
| Limit fills on touch | Yes |
| Limit gap fills at the level, not the open | Yes |
| Commission on one side only | Yes |
| Limits checked before stops | Yes, after adding a test (first survived) |
| No stop check after a market entry | Yes |
| Warm-up orders not discarded | Yes |
| `reduce_only` ignored | Yes |
| Fill at the signal bar's close (look-ahead) | Yes |
| Slices share engine memory | Yes |
| Strategy sees all bars | Yes |
| Look-ahead check without mirroring | Yes, after adding a test (first survived) |
| Sharpe with population stdev | Yes |
| Sharpe not annualized by √252 | Yes |
| Break-even counted as a win | Yes |
| Walk-forward test overlaps training | Yes |

## Problems found on the way

[[F-015 NumPy slices expose the full array through base|F-015]] · [[F-016 Truncating the future misses one-bar peeks|F-016]] · [[F-017 Windows can serve js files as plain text|F-017]] · [[F-018 Readout showed the previous symbol's prices|F-018]] · [[F-019 A Phase 1 browser check passed for the wrong reason|F-019]] · [[F-020 Stops at entry plus or minus ATR produced impossible prices|F-020]]

## Screenshots

![[2026-11-10-s3-backtest.png]]

![[2026-11-10-s3-optimize.png]]

![[2026-11-10-s3-chart.png]]

## Not verified

Databento; a backtest across a real roll of back-adjusted data; the automatic browser opening of `run.py`.
