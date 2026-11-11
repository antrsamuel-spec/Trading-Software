---
id: D-080
date: 2026-11-11
status: active
tags: [decision, phase-9]
---

# D-080: Positioning data is used only once it was public

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** A bar can only use a positioning value that was published before the bar closed, so no future information leaks in.

**Decision:** Every value carries `known_at`: metrics = file stamp + 5 minutes (F-050), funding = settlement time, DVOL = candle open + 1 hour. A bar uses the latest value with known_at strictly before its close (merge_asof, exact matches excluded). Values older than 30 min (metrics), 9 h (funding) or 3 h (DVOL) count as missing instead of being carried over gaps. Checked on real bars by scripts/verify_alt_data.py (0 leaks).

**Why:** The decision is made at the close and filled at the next open; anything published at or after the close must not be visible.
