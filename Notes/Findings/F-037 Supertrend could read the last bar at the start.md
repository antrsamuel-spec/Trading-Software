---
id: F-037
found: 2026-11-11
area: backtest
tags: [finding]
---

# F-037: Supertrend could read the last bar at the start

Index: [[Findings]]

> **In plain words:** On the very first bar, one indicator could have looked at the LAST bar of the data, which is the future.

**What:** Supertrend used close[i-1]; at i = 0 Python wraps that to the final bar. Only reachable with an ATR period of 1.

**Fix / consequence:** Bar 0 is skipped. Found by reading the code before the causality test ran; the test covers it now.

**Evidence:** Code review, 2026-11-11.
