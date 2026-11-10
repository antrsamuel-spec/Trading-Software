---
id: D-033
date: 2026-11-10
status: active
tags: [decision]
---

# D-033: Look-ahead guard - copies, truncation and mirroring

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** The backtester makes it impossible, through normal means, for a strategy to see tomorrow's prices, and double-checks by scrambling the future to see if anything earlier changes.

**Decision:** Strategies get `SeriesView` objects that end at the current bar and hand out copies only. `lookahead.py` reruns each strategy with the future removed and with the future mirrored; every earlier decision must stay identical.

**Why:** Plain NumPy slices leaked the whole future through `.base` ([[F-015 NumPy slices expose the full array through base|F-015]]). Truncation alone missed one-bar peeks ([[F-016 Truncating the future misses one-bar peeks|F-016]]).

**Notes:** No check can catch a strategy that reads data obtained outside the engine; that must be ruled out by reading the code.
