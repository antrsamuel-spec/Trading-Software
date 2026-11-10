---
id: D-014
date: 2026-11-09
status: active
tags: [decision]
---

# D-014: ES tick value and point value are separate

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** One ES tick is worth $12.50; a full point is worth $50.

**Decision:** Config stores `tick_size = 0.25` and `tick_value = 12.50`. Point value is derived: $50.
**Why:** The project brief says "point value ... $12.50", but that is the value of one tick. Using $12.50 per point would understate ES P&L by a factor of four.

**Confirmed by the owner, 2026-11-10:** the ES point value is $50.
