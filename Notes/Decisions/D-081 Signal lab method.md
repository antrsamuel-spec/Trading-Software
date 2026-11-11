---
id: D-081
date: 2026-11-11
status: active
tags: [decision, phase-9]
---

# D-081: Signal lab method

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** The Research tab measures whether a number predicts future returns, honestly.

**Decision:** Forward return = next bar's open to the open h bars later (as the engine trades). In-sample = first 70% (adjustable), unseen = the rest; bucket edges from in-sample only. IC = Spearman rank correlation; t = IC x sqrt((n-2)/(1-IC^2)) with n = non-overlapping observations (F-052). Bonferroni bar |t| >= Phi^-1(1 - 0.025/N) after N signals tried (counted automatically per browser). Costs: one round trip in basis points. Verdicts: promising (significant, same sign unseen, beats costs), too small (beats noise not costs), unstable, noise. Stability: IC per week (or day), cumulative; by hour of day.

**Why:** Testing a feature before wrapping it in a strategy separates 'is there information?' from 'are my entries and exits good?'.
