---
tags: [phase]
phase: 9
---

# Phase 9 - Signal Lab and Positioning Data

Up: [[Index]] · Session: [[2026-11-11 S11 Phase 9 build]] · Verification: [[2026-11-11 S11 Verification]]

> **In plain words:** free data on how crypto traders are positioned, and a lab that tests whether any indicator predicts returns.

## What works (verified)
- Funding, open interest, long/short ratios (top traders and all accounts), taker ratio (5-minute, since 2020-09), DVOL (hourly, since 2021-03) for BTC and ETH
- Timing-safe alignment (+5 min file rule, strict before-close, max age), live fill for today; verified against live data
- 17 positioning indicators in the builder; strategies and portfolios can use them
- Research tab: buckets, IC by horizon (decay), unseen-data check, costs, stability over time, by hour, multiple-testing bar, verdict; "Use in a strategy"

## Limits
- Positioning data is BTC and ETH only (Binance, Deribit); no free equivalent for CME futures
- The lab tests one feature at a time (no combinations or regressions)
- First run of a long 5-minute-data window downloads one file per day (~2 minutes per year)
- Bucket edges are fixed from the in-sample part; regime changes can make them stale
