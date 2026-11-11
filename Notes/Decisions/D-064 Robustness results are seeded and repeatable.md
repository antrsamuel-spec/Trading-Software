---
id: D-064
date: 2026-11-11
status: active
tags: [decision, phase-6]
---

# D-064: Robustness results are seeded and repeatable

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 6 - Robustness Lab]]

> **In plain words:** Running the same robustness test twice gives exactly the same numbers.

**Decision:** Every random draw uses NumPy's generator with a user-visible seed (default 7); different tests use seed, seed+1, seed+2.

**Why:** Reproducibility rule from the original brief.
