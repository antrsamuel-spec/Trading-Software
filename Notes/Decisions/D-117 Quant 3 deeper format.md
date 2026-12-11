---
id: D-117
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-117: Quant 3 upgraded to the deeper lesson format

Index: [[DECISIONS]] · Plain English: [[PE-48 The time-series lessons got deeper]] · Phase: [[Phase 31 - Quant 3 Deeper]] · Previous: [[D-116 Quant 2 deeper format|D-116]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]]

> **In plain words:** the ten time-series lessons now each have a fully worked example, an extra programming exercise and four paper problems, and honest study times of 45-48 minutes.

**Owner request (2026-12-10):** "go ahead with quant 3".

**Decisions:**
- Same format as D-115: "Putting it together" and "Work it by hand" before the quiz; existing steps unchanged.
- Study time 20-24 → 45-48 minutes per lesson (462 in total, was 224).
- 10 new exercises: acf-band, ar-r2, ar-variance, overfit-oos, ewma-halflife, garch-term, rolling-t, spread-halflife, kalman-gain, noise-bias (Quant 3 now 30).
- `quant.test.ts` enforces the format for Quant 1-3; `ui_check.mjs` runs the noise-bias simulation in the browser.
