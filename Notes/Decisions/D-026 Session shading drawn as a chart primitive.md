---
id: D-026
date: 2026-11-09
status: active
tags: [decision]
---

# D-026: Session shading drawn as a chart primitive

Index: [[DECISIONS]] · Decided 2026-11-09

**Decision:** Overnight shading is painted as solid bands behind the candles, by a small drawing plugin (a "series primitive") in `web/app.js`.

**Why:** The first version used a hidden histogram series, which drew thin vertical stripes with gaps.

**Pitfall:** the first plugin painted nothing, because the library returns 0 for fractional bar positions ([[F-008 logicalToCoordinate returns 0 for fractional positions]]). `scripts/ui_check.mjs` now samples canvas pixels so this kind of silent rendering failure is caught.
