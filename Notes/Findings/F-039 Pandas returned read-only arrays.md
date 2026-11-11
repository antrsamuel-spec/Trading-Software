---
id: F-039
found: 2026-11-11
area: backtest
tags: [finding]
---

# F-039: Pandas returned read-only arrays

Index: [[Findings]]

> **In plain words:** One indicator crashed because the data library now hands out arrays that can't be changed.

**What:** pandas copy-on-write: `.to_numpy()` of a group result can be read-only.

**Fix / consequence:** Explicit copies where an array is modified. Found by the all-indicator test.

**Evidence:** tests/test_builder.py, 2026-11-11.
