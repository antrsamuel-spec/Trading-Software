---
id: D-115
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-115: Quant 1 upgraded to the deeper lesson format

Index: [[DECISIONS]] · Plain English: [[PE-46 The maths lessons got deeper]] · Phase: [[Phase 29 - Quant 1 Deeper]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]]

> **In plain words:** the ten maths lessons now each have a fully worked example, a third programming exercise and four problems to solve on paper, and they say honestly that they take 45-50 minutes.

**Owner request (2026-12-10):** "upgrade quant 1-4 to the deeper format first". One phase per part, starting with Quant 1.

**Decisions:**
- Every Quant 1 lesson gets two new steps before the quiz: "Putting it together" (one fully worked example that ties the lesson together, plus a third exercise) and "Work it by hand" (four problems, worked solutions in a closed `:::deeper` block).
- Existing steps are kept unchanged, so nothing already learned is lost.
- Study time raised from 18-24 to 45-48 minutes per lesson (465 in total).
- 10 new exercises: recovery-gain, repeat-tests, tail-frequency, many-bets, ci-coverage, second-order, line-search, target-weights, equicorr, antithetic-mc. `quant.test.ts` now enforces the format for Quant 1.
