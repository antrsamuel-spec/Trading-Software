---
id: D-010
date: 2026-11-09
status: active
tags: [decision]
---

# D-010: Freshness is measured against the market

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** 'Fresh' means close to the latest moment the market was open, so weekends don't count as stale.

**Decision:** Staleness = latest moment the market was open − end of newest bar. Exactly 60 minutes is fresh.
**Why:** The specification says "relative to the market". Wall-clock age would flag every weekend as stale and teach the owner to ignore the warning.
