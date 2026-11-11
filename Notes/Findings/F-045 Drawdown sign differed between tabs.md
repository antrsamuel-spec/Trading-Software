---
id: F-045
found: 2026-11-11
area: integration
tags: [finding, audit]
---

# F-045: Drawdown sign differed between tabs

Index: [[Findings]] · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** Backtest showed max drawdown as a positive amount; Portfolio and Robustness as a negative one.

**What:** Backtest showed max drawdown as a positive amount; Portfolio and Robustness as a negative one.

**Fix / consequence:** One convention ([[D-077 Drawdowns are reported as positive amounts|D-077]]); found when the one-leg portfolio test compared the two.

**Evidence:** Full project audit, 2026-11-11.
