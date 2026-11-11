---
id: D-068
date: 2026-11-11
status: active
tags: [decision, phase-7]
---

# D-068: Strategy definition format - stages, rules, operands

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 7 - Strategy Builder]]

> **In plain words:** A strategy is a list of stages; each stage holds rules like 'RSI is below 30'.

**Decision:** Stages: filters, long entry, short entry, long exit, short exit (each ALL or ANY of its rules), exits (trailing stop, reverse on opposite signal), risk (the shared risk layer), limits (quantity, max entries per day). Rule = left operand, operator (12: gt, ge, lt, le, eq, ne, cross_above, cross_below, between, outside, rising, falling), right operand(s). Operand = indicator output with settings, 'bars ago' offset and multiplier, or a number. A NaN (warm-up) makes a rule false. Both long and short signals on one bar cancel out. Every number becomes an optimizer setting named like `le1.right` or `le1.left.period`; the definition's hash is part of the result fingerprint.

**Why:** One explicit format that the UI, API, optimizer and fingerprint all share.
