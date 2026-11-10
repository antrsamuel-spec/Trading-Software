---
id: D-035
date: 2026-11-10
status: active
tags: [decision]
---

# D-035: Example strategy definitions

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** The two built-in strategies are deliberately simple test subjects for the machine. They are not trading advice.

**Decision:** Moving-average crossover: long when the fast simple average crosses above the slow one, short when it crosses below, always in the market after the first cross. Breakout: enter when a bar closes beyond the previous N bars' high or low; protective stop K x ATR from the fill (ATR = simple average of true range); exit on the stop or a close beyond the opposite channel.

**Why:** The simplest versions that exercise market orders, reversals, attached stops and reduce-only exits. Both are labelled examples with no claim of profitability.
