---
id: D-077
date: 2026-11-11
status: active
tags: [decision, audit]
---

# D-077: Drawdowns are reported as positive amounts

Index: [[DECISIONS]] · Decided 2026-11-11 · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** 'Max drawdown $4,410' means the same thing in every tab.

**Decision:** Every headline max drawdown (backtest metrics, portfolio metrics, leg drawdowns, diversification, robustness 'actual') is a positive dollar size (code label A-04). Drawdown CHART series stay at or below zero, and the robustness reshuffle percentiles stay <= 0 internally but are displayed as sizes.

**Why:** The same label had opposite signs in different tabs (F-045).
