---
id: D-016
date: 2026-11-09
status: active
tags: [decision]
---

# D-016: Invalid bars are dropped, never repaired

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Broken price rows are thrown away, never patched up.

**Decision:** Rows with missing prices or impossible OHLC are dropped and logged. Missing volume becomes 0.
**Why:** Editing a provider's prices would hide data problems and make results harder to verify.
