---
id: D-063
date: 2026-11-11
status: active
tags: [decision, phase-6]
---

# D-063: Deflated Sharpe uses the settings actually tried

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 6 - Robustness Lab]]

> **In plain words:** When the setup comes from the optimizer, the luck correction uses how many settings were tried and how different their results were.

**Decision:** From the optimizer: trials = number of combinations, variance = spread of their in-sample Sharpe ratios. From Backtest: trials defaults to 1 and the user can enter an honest count; the variance is then the sampling variance of one Sharpe estimate, and the result says so.

**Why:** The deflation is only as honest as the trial count; the optimizer knows it exactly.
