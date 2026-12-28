---
id: D-174
date: 2026-12-28
status: active
tags: [decision, alerts]
---

# D-174: How condition alerts decide

Index: [[DECISIONS]] · OBRIUM item 7

> **In plain words:** the part that decides when an alert goes off is written and tested. You cannot set such an alert in the app yet.

## Decided
- A rule fires when it becomes true, not while it stays true, and never on its first look. A countdown set inside its own window therefore stays quiet for that event.
- Headlines, large trades, calendar events and strategy signals fire once each.
- Missing data is unknown: it neither fires a rule nor makes it forget it was true.
- Once, once per candle or every time; cooldown; expiry; on candle close or as it happens.
- Indicator values use the chart's own calculation; strategy signals must come from the engine that backtests them.

## Still to do
Live data for each kind, the screen to set rules, saving them, and tests on recorded market data (the current tests use made-up values).
