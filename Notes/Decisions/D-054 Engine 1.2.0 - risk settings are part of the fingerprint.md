---
id: D-054
date: 2026-11-10
status: active
tags: [decision, phase-4]
---

# D-054: Engine 1.2.0 - risk settings are part of the fingerprint

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 4 - Charts, Risk and Gamma]]

> **In plain words:** A result's unique code now includes the risk settings, so two different risk setups never share a code.

**Decision:** ENGINE_VERSION 1.2.0; risk settings are added to the fingerprint JSON.

**Why:** Reproducibility: the same code must mean the same result.
