---
id: D-041
date: 2026-11-10
status: active
tags: [decision]
---

# D-041: Volume stored as a decimal

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Trading volumes can now include fractions, because Bitcoin is traded in thousandths of a coin.

**Decision:** Volume is float64 everywhere: cache, API, engine. Previously it was a whole number.

**Why:** Crypto trades in fractions of a coin (0.001 BTC steps). Rounding to whole coins would destroy almost all of it.

**Notes:** Cached CME files with whole-number volume are read back as decimals without change. Changing types exposed a fingerprint bug ([[F-023 Same numbers, different types, different fingerprint|F-023]]).
