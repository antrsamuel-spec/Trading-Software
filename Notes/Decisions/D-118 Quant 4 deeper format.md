---
id: D-118
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-118: Quant 4 upgraded to the deeper lesson format

Index: [[DECISIONS]] · Plain English: [[PE-49 The derivatives lessons got deeper]] · Phase: [[Phase 32 - Quant 4 Deeper]] · Previous: [[D-117 Quant 3 deeper format|D-117]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]]

> **In plain words:** the ten lessons on randomness in continuous time, options and futures now each have a fully worked example, an extra programming exercise and four paper problems, and honest study times of 45-48 minutes. All five quant parts now use the same format.

**Owner request (2026-12-10):** "go ahead with quant 4".

**Decisions:**
- Same format as D-115; existing steps unchanged.
- Study time 22-24 → 45-48 minutes per lesson (460 in total, was 228).
- 10 new exercises: reflection, ito-check, spread-payoff, one-step, atm-approx, breakeven-move, vol-pnl, iv-newton, cv-reduction, funding-pnl (Quant 4 now 29).
- `quant.test.ts` enforces the format for Quant 1-4 (Quant 5 already had its own test); `ui_check.mjs` runs the reflection-principle simulation in the browser.
- Nothing in the new material is advice to trade options, futures or carry; the carry example lists how it loses money.
