---
id: D-011
date: 2026-11-09
status: active
tags: [decision]
---

# D-011: Yahoo limits enforced before requesting

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Yahoo only gives limited history per bar size; the program asks only for what Yahoo can give.

**Decision:** 1m: 29 days back, in chunks of at most 7 days. 5m/15m: 59 days. 1h: 729 days.
**Why:** Over-limit requests return an empty frame instead of an error, which looks like "no data". Measured on 2026-11-09: 1m at 8 days per request worked and 9 failed; 5m at 59 days worked and 61 failed; 1h at 729 worked and 735 failed. Yahoo does not publish these limits, so they may change.
