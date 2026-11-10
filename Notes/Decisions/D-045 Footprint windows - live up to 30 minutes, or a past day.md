---
id: D-045
date: 2026-11-10
status: active
tags: [decision]
---

# D-045: Footprint windows - live up to 30 minutes, or a past day

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** You can study any past day exactly, or watch the last half hour live.

**Decision:** The Footprint tab offers 'Past day' (any published UTC day, up to 24 hours, exact) or 'Live' (the last 5 to 30 minutes, approximate, refreshed every 30 seconds). At most 96 bars are drawn at once.

**Why:** The live feed is too slow for longer windows ([[F-024 Binance's live trade feed is slow|F-024]]). Past days are fast and exact, which suits studying.

**Notes:** A past day correctly shows a red STALE badge: it is historical data, and the freshness rule says so.
