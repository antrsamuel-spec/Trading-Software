---
tags: [phase]
phase: 2
status: complete-awaiting-review
---

# Phase 2: Backtesting Engine

Up: [[Index]] · Evidence: [[2026-11-10 S3 Verification]] · Plain version: [[PE-06 What a backtest is]]

> **In plain words:** The backtester replays history bar by bar, pretends to follow a strategy's rules, and reports what would have happened, with costs and without peeking at the future.

## Acceptance

| Requirement | Result | How it was checked |
|---|---|---|
| Both example strategies run end to end from the UI | Done | Browser check: both ran, with trades, charts and trade list |
| Results reproducible across two runs | Done | Browser "Re-run on the same data": Identical; CLI `--check-repro`: IDENTICAL; API test, 3 runs |
| Tests cover fill logic, slippage, commissions, look-ahead guard | Done | 237 Python tests; 16/16 deliberate breaks caught |

## Requirements

| Item | Result | Where |
|---|---|---|
| Bar-based, event-driven engine; strategy sees bars up to the current one | Done | `backtest/engine.py`, `context.py` |
| `on_bar(context)` returns orders | Done | `backtest/strategy.py` |
| Example SMA crossover and breakout with ATR stop, labelled examples | Done | `backtest/strategies.py`, [[D-035 Example strategy definitions\|D-035]] |
| Commission per contract per side, marked to verify | Done | $2.50 placeholder, [[D-031 Cost defaults - $2.50 commission, 1 tick slippage, $100,000 capital\|D-031]] |
| Slippage in ticks, default 1 | Done | `config/execution.toml` |
| Tick size and point value from config | Done | `config/contracts.toml` |
| Limit fills only when traded through | Done | [[Fill Rules]] |
| Metrics, with Sharpe annualization stated | Done | [[D-032 Metric definitions\|D-032]] |
| Trade CSV, equity and drawdown charts in UI | Done | Backtest tab |
| Train/test split, walk-forward, sweep warning, IS beside OOS | Done | Optimize tab, [[D-034 Walk-forward and sweep design\|D-034]] |
| Signals at close execute at next open; tests fail on look-ahead | Done | [[D-033 Look-ahead guard - copies, truncation and mirroring\|D-033]] |
| Command-line example | Done | `scripts/run_backtest.py` |
| React + TypeScript UI (owner's request) | Done | [[D-028 React frontend built outside the vault\|D-028]] |

## Not verified

- Backtests on Databento data (no key).
- Back-adjusted series across a real roll in a backtest (possible after 2026-12-14 with Yahoo contracts).
- Performance on very long histories. 1h over 729 days is about 11,000 bars, which runs in under a second; a 60-combination sweep on 59 days of 5m bars was not timed.

## Known limitations

- One instrument per backtest; no portfolio.
- Bars only: within a bar the order of high and low is unknown, so the pessimistic assumption is used.
- The commission is a placeholder until the owner's broker figure is known.
- Results from Yahoo's continuous series include roll jumps; a warning is shown and the Yahoo contracts source avoids them.
