---
id: D-065
date: 2026-11-11
status: active
tags: [decision, phase-6]
---

# D-065: Stability map instead of a single best setting

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 6 - Robustness Lab]]

> **In plain words:** The optimizer now shows a coloured map so you can see whether nearby settings also work.

**Decision:** When exactly two settings vary in an in-sample/out-of-sample sweep, a heatmap of out-of-sample net P&L is shown, with the in-sample favourite outlined.

**Why:** A lone good cell among bad neighbours is the classic sign of overfitting.
