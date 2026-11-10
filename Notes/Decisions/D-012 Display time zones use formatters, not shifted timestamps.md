---
id: D-012
date: 2026-11-09
status: active
tags: [decision]
---

# D-012: Display time zones use formatters, not shifted timestamps

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Times are stored in one universal clock and only converted for display.

**Decision:** Chart data stays in UTC; formatters render the chosen zone.
**Why:** Shifting timestamps creates duplicate times in the autumn DST hour, and the chart requires strictly ascending times.
