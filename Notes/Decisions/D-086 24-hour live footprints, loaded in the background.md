---
id: D-086
date: 2026-11-15
status: active
tags: [decision]
---

# D-086: 24-hour live footprints, loaded in the background

Index: [[DECISIONS]] · Decided 2026-11-15 · Session: [[2026-11-15 S13 Timeframes and 24-hour footprints]]

> **In plain words:** The live footprint can now reach back 24 hours. The newest part appears immediately; older hours download in the background and the chart fills in.

**Decision:** Live windows from 5 minutes to 24 hours. Up to 30 new minutes still load while the page waits; whole older hours are listed as missing and fetched by a background loader (orderflow/trades.py HistoryLoader): newest first, with a 0.25 s pause between requests (~50 requests/min including network time, under half of Binance's 2,400 weight/minute at 20 per request, so the rest of the app stays responsive), stopping 15 minutes after the last request. The time-left estimate uses actual throughput. Bars overlapping an hour still loading are not shown (they would look complete but are not). The page shows 'N of M hours ready, about X min left' and refreshes every 10 s while loading. Loaded hours stay in the hourly cache, so each hour is downloaded once; past days still come from the fast exact daily files once Binance publishes them.

**Why:** Owner request. Binance's free live feed is slow and rate-limited (a busy hour ~250 requests, F-024), so 24 hours cannot be fetched while the page waits; measured speed: see the verification note.
