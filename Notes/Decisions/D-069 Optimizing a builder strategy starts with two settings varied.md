---
id: D-069
date: 2026-11-11
status: active
tags: [decision, phase-7]
---

# D-069: Optimizing a builder strategy starts with two settings varied

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 7 - Strategy Builder]]

> **In plain words:** When a builder strategy is sent to the optimizer, only its first two numbers are varied at first, so the run stays small and the stability map works.

**Decision:** gridAround(..., maxVaried=2) for builder strategies; other settings keep their single value and can be widened by hand.

**Why:** Varying every setting of a builder strategy at x0.75/x1/x1.25 would exceed the 60-combination limit immediately.
