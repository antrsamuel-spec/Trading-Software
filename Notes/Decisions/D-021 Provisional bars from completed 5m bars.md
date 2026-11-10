---
id: D-021
date: 2026-11-09
status: active
tags: [decision]
---

# D-021: Provisional bars from completed 5m bars

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** On hourly charts, the hour in progress is shown faded, built from finished 5-minute bars.

**Decision:** On the 15m and 1h charts, the bar still forming is built from completed 5m bars and drawn faded, labelled PROVISIONAL. Its "data as of" is the end of the newest 5m bar.

**Why:** Only completed bars are kept ([[D-006 Only completed bars are stored or shown|D-006]]). On the hourly chart that put staleness near or over 60 minutes for part of every hour. Measured at 21:53 UTC: 53.7 minutes without provisional bars, about 15 with them.

**Never used for backtests:** provisional bars only appear when the API is called with `provisional=true`. The default, and all Phase 2 code, gets completed bars only.

**Limit:** a provisional bar's high, low, close and volume change until the provider's own bar arrives and replaces it.
