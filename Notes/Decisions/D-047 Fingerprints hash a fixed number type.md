---
id: D-047
date: 2026-11-10
status: active
tags: [decision]
---

# D-047: Fingerprints hash a fixed number type

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** The unique code for a backtest result now depends only on the numbers, not on how the computer happened to store them.

**Decision:** Bar values are converted to float64 before hashing into a result's fingerprint, and the cache returns the same type it stores.

**Why:** A failing reproducibility test showed identical numbers hashing differently as integers and as decimals ([[F-023 Same numbers, different types, different fingerprint|F-023]]).
