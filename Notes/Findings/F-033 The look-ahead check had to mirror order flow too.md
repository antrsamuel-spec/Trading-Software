---
id: F-033
found: 2026-11-10
area: backtest
tags: [finding]
---

# F-033: The look-ahead check had to mirror order flow too

Index: [[Findings]]

> **In plain words:** The safety check that catches strategies peeking into the future only flipped prices; it now also flips who was buying and selling.

**What:** The mirror test reflected prices after the cut but left delta, volumes and stacks unchanged, so a strategy reading future order flow would only be caught by the truncation test.

**Fix / consequence:** mirror_after now swaps buy/sell volumes and stacks, negates delta, and reflects cumulative delta and POC. A deliberate leak of future delta is caught (negative-control test).

**Evidence:** tests/test_orderflow_strategies.py, 2026-11-10.
