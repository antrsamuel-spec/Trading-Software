---
id: D-079
date: 2026-11-11
status: active
tags: [decision, phase-9]
---

# D-079: Free positioning and volatility data for BTC and ETH

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** The app now uses free data on how traders are positioned (funding, open interest, long/short) and on options-implied volatility.

**Decision:** Binance daily 'metrics' files (5-minute open interest, top-trader and all-account long/short ratios, taker buy/sell ratio; since 2020-09-01) and monthly funding files, all checksum-verified from data.binance.vision; the live statistics endpoints for today and the current month's funding; Deribit's DVOL index (hourly, since 2021-03-24). Cached as Parquet under <cache>/alt; only finished days/months are stored. ES/NQ/YM/RTY: not configured (no free equivalent).

**Why:** Owner chose Phase 9 = signal lab + crypto positioning data: free, long history, far less used than chart indicators.
