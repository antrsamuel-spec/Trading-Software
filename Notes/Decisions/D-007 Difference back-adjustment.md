---
id: D-007
date: 2026-11-09
status: active
tags: [decision]
---

# D-007: Difference back-adjustment

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** When one contract replaces the next, older prices are shifted so the switch doesn't look like a price jump.

**Decision:** At each roll, shift all older prices by (new close − old close) on the last bar both contracts traded. Arithmetic uses integer ticks.
**Why:** Preserves every point move a holder experienced, which is what P&L in points needs. Integer ticks avoid floating-point drift.
**Limits:** Past levels will not match historical quotes and can even go negative over long histories. Percentage returns computed from adjusted prices are distorted. Each roll shifts all earlier levels, so a level-based rule sees values that depend on later rolls; Phase 2 must account for that.
