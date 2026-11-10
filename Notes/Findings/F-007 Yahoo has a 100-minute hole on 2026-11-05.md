---
id: F-007
found: 2026-11-09
area: data
tags: [finding]
---

# F-007: Yahoo has a 100-minute hole on 2026-11-05

Index: [[Findings]]

> **In plain words:** Yahoo's data is missing 100 minutes in the middle of the trading day on 5 Nov 2026.

**What:** Yahoo has no ES bars from 17:00 to 18:40 UTC on 2026-11-05 (11:00 to 12:40 CT, regular hours), in 1m, 5m and 15m data and in ESZ26.CME alike.

**Why it matters:** Free data has holes even in regular hours. Indicators and backtests across that window are affected. The gap report shows it.

**Evidence:** Gap report, then a direct Yahoo download, 2026-11-09.

**Related:** [[D-024 Gap report counts, never fills]]
