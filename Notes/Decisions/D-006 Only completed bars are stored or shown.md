---
id: D-006
date: 2026-11-09
status: active
tags: [decision]
---

# D-006: Only completed bars are stored or shown

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Only finished price bars are used; a bar still forming could change.

**Decision:** Drop any bar still forming. For Yahoo, also drop the newest row when it ended within 20 minutes of the fetch.
**Why:** A live probe showed Yahoo's last row had volume 0 and a close that changed between calls, although its bar time was about 8 minutes past. A clock check alone would cache a bar that later changes.
**Cost:** Chart lags by one extra bar.
