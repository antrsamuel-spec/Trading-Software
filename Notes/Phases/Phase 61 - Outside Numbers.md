---
tags: [phase]
phase: 61
---

# Phase 61 - Outside Numbers

Up: [[Index]] · Decisions: [[D-150 Another market as a measure|D-150]], [[D-151 Futures positions count from their publication|D-151]], [[D-152 The spot market next to the contract|D-152]] · Session: [[2026-12-28 S64 Outside numbers]] · Plain English: [[PE-78 Looking outside the chart]] · Builds on: [[Phase 60 - Edge Lab]]

> **In plain words:** until now a rule could only look at its own price chart. It can now also look at a second market, at who is betting which way in the futures market, and at the market where the coin itself is bought. There are two new pages and three long lessons. In our own tests none of these numbers predicted anything by itself, and the lessons show that.

Branch `phase-61-outside-numbers`, on top of phase 60. Third part of the programme of five phases (59 to 63).

## What was added

| Where | What |
|---|---|
| Builder, laboratory, backtest | Three new groups of measures: **another market** (5), **futures positioning** of the CFTC (6), **spot market** (4) |
| Terminal `COT` | 19 markets, the most unusual first; for each one the history of every group of traders and a button that tests it |
| Terminal `SPOT` | Gap between contract and coin, spot's share of all trading, share started by buyers |
| Academy | [[AC E1.9 Another market as a condition\|E1.9]], [[AC E1.10 Who holds the futures\|E1.10]], [[AC E1.11 Spot and contract\|E1.11]], with three drawings, three practice tasks and three Python exercises |
| Legal texts | Privacy policy 2.21 and data sources: the CFTC and Binance's spot data are named |

## Where the code is
- `src/tradinglab/altdata/cftc.py`, `spot.py`, `service.py`; `builder/indicators.py`; `api/backtest_routes.py`, `research_routes.py`.
- `frontend/src/terminal/CotScreen.tsx`, `SpotScreen.tsx`.
- `scripts/outside_study.py`: repeat the study.

## Verification
- 1,062 Python tests, 1,060 in the browser's Python (2 skipped), 522 interface tests: all passed
- **Full `ui_check.mjs`:** 689 checks, 688 passed and 1 failed: the guided tour of the spot lesson opened the page for whatever market the panel last showed, and a share has no spot market. The tour now always opens Bitcoin; the three new tours were run again with a share in the panel first and passed. The full check was not repeated after that change
- The browser checks compare the funds' position with the CFTC's raw report, and the gap and spot's share with Binance's candles of both markets
- An earlier run found that a missing spot market looked like a broken connection ([[F-119 A missing spot market looked like a broken connection|F-119]])

## Limits
- CFTC reports exist only for markets traded at US futures exchanges, and are used from 2023. Solana and XRP begin in July 2025.
- The delays of past reports are a list made by hand. A new disruption has to be added.
- Spot measures need a market on Binance.
- Findings: [[F-118 What our tests of outside numbers say|F-118]], [[F-119 A missing spot market looked like a broken connection|F-119]].
