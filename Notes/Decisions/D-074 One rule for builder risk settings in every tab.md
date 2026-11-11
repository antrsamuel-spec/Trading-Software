---
id: D-074
date: 2026-11-11
status: active
tags: [decision, audit]
---

# D-074: One rule for builder risk settings in every tab

Index: [[DECISIONS]] · Decided 2026-11-11 · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** A strategy you built always uses its own stops and sizing, whichever tab runs it, unless you set different ones.

**Decision:** build_strategy applies a builder definition's risk settings whenever the request has none (code label A-01). Backtest, Optimize, Robustness, Portfolio and the command line all go through it; responses report the risk settings actually used, and the Backtest/Optimize risk forms show them when a builder strategy is picked. Replaces the portfolio-only rule of D-072.

**Why:** The audit found the same strategy giving different results depending on which button opened it (F-042).
