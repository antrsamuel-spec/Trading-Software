---
id: D-005
date: 2026-11-09
status: active
tags: [decision]
---

# D-005: Cache format and partitioning

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Prices are saved on this computer, one file per day, so they aren't downloaded twice.

**Decision:** One Parquet file per source, symbol, interval and UTC date. Metadata stores `fetched_at` and `final`. Writes are atomic.
**Rules:** A day is final when fetched at least 2 hours after its UTC end. Final days are never requested again. Other days refresh at most every 60 seconds. New rows merge with existing ones. Only raw prices are cached; adjusted prices are rebuilt, since each roll changes them.
**Why 2 hours:** Gives providers time to publish corrections to the most recent bars.
**Empty responses:** A fully empty response writes nothing, because it may be a failure. An empty day counts as final only when real bars exist on both sides of it.
