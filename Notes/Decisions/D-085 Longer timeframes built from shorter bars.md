---
id: D-085
date: 2026-11-15
status: active
tags: [decision]
---

# D-085: Longer timeframes built from shorter bars

Index: [[DECISIONS]] · Decided 2026-11-15 · Session: [[2026-11-15 S13 Timeframes and 24-hour footprints]]

> **In plain words:** The charts now offer 1m, 5m, 15m, 30m, 1h, 2h, 4h and 1D; the longer ones are put together from shorter bars.

**Decision:** 30m is built from 15m bars, 2h/4h/1D from 1h bars (data/resample.py), for every data source. Multi-hour bars align to the session open (CME 17:00 Chicago: 17-19, 19-21 ...; crypto from 00:00 UTC), computed in exchange time so daylight-saving changes do not shift them. 1D = one trading day (CME trade date; UTC day for crypto), stamped at its session open like every bar (a Tuesday CME bar is stamped Monday 17:00 Chicago), but shown with its trade date and labelled 'Trading day', never 'Overnight', and never shaded. A bar is complete once the last market moment before its end is covered, so a bar cut short by the 16:00 close completes at the close; the still-forming bar is display-only (provisional), never used by backtests. Lookback choices stay inside Yahoo's limits including the extra history needed (30m: 58 days, 2h/4h/1D: 720 days).

**Why:** Owner request (2026-11-15). Building from shorter bars works for every source, reuses the cache and keeps one consistent definition.
