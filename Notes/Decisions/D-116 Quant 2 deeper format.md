---
id: D-116
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-116: Quant 2 upgraded to the deeper lesson format

Index: [[DECISIONS]] · Plain English: [[PE-47 The statistics lessons got deeper]] · Phase: [[Phase 30 - Quant 2 Deeper]] · Previous: [[D-115 Quant 1 deeper format|D-115]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]]

> **In plain words:** the ten statistics lessons now each have a fully worked example, an extra programming exercise and four paper problems, and honest study times of 45-48 minutes.

**Owner request (2026-12-10):** "go ahead with quant 2".

**Decisions:**
- Same format as D-115: "Putting it together" (worked example + exercise) and "Work it by hand" (four problems, closed solutions) before the quiz. Existing steps unchanged.
- Study time 22-24 → 45-48 minutes per lesson (465 in total, was 226).
- 10 new exercises: vol-se, lr-test, power-sim, boot-sharpe, r-squared, overlap-t, expected-max, beta-prob, trimmed-mean, holdout-split (Quant 2 now 31).
- `quant.test.ts` enforces the format for Quant 1 and 2; `ui_check.mjs` runs the expected-max exercise in the browser.
