---
id: D-070
date: 2026-11-11
status: active
tags: [decision, phase-7]
---

# D-070: Indicator catalogue rules

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 7 - Strategy Builder]]

> **In plain words:** The 122 indicators follow fixed, documented formulas and never use future data.

**Decision:** Wilder smoothing for RSI/ATR/ADX (alpha 1/period), EMA alpha 2/(period+1), both started at the first real value. Indicators normally drawn shifted forward (Ichimoku spans, Chikou, centred DPO) are offered only un-shifted or not at all. Opening range is NaN until the range has finished forming. Day-based levels use the instrument's trading day. Full list: [[Indicator Catalogue]].

**Why:** Predictable, checkable definitions; causality is non-negotiable.
