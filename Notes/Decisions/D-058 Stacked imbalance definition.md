---
id: D-058
date: 2026-11-10
status: active
tags: [decision, phase-5]
---

# D-058: Stacked imbalance definition

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 5 - Order-flow Strategies]]

> **In plain words:** How the app decides that buyers or sellers clearly dominated a price.

**Decision:** Diagonal comparison, as on common footprint tools: a row has a BUY imbalance when its ask volume >= 3x the bid volume one row lower; a SELL imbalance when its bid volume >= 3x the ask volume one row higher. Empty opposite rows count as zero. buy_stack / sell_stack = the longest run of adjacent imbalance rows in the bar; empty rows break a run. Ratio fixed at 3 (300%).

**Why:** A fixed definition computed once per bar keeps features independent of strategy settings and makes results comparable.
