---
id: D-043
date: 2026-11-10
status: active
tags: [decision]
---

# D-043: Trade data - exact daily files, approximate live feed

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Past days use a complete, exact record of every trade. The last few minutes use a quicker but slightly blurred feed, and the screen says which is which.

**Decision:** Past UTC days come from Binance's per-fill daily 'trades' files (checksum verified) and are marked exact. Today, or a day not yet published, comes from the live aggTrades endpoint, marked approximate and capped at 30 new minutes per request. Both are cached per UTC hour. An approximate hour is replaced by the exact file once it's published.

**Why:** Per-fill files match Binance's own bars exactly ([[F-025 Merged trades don't match bars - per-fill files do|F-025]]). The live feed is slow ([[F-024 Binance's live trade feed is slow|F-024]]) and only offers merged trades for free.

**Notes:** The 'trade data not configured' path required by the brief applies to CME symbols, with a message explaining why.
