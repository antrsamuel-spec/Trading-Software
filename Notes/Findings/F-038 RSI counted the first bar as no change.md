---
id: F-038
found: 2026-11-11
area: backtest
tags: [finding]
---

# F-038: RSI counted the first bar as no change

Index: [[Findings]]

> **In plain words:** RSI started slightly off because the first bar was treated as 'no gain, no loss'.

**What:** The first bar has no previous close; it was fed into the smoothing as a zero.

**Fix / consequence:** Smoothing now starts at the first real change. A hand-checked test caught it (73.3 instead of 75).

**Evidence:** tests/test_builder.py, 2026-11-11.
