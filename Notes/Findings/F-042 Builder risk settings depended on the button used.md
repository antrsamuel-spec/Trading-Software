---
id: F-042
found: 2026-11-11
area: integration
tags: [finding, audit]
---

# F-042: Builder risk settings depended on the button used

Index: [[Findings]] · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** A builder strategy ran with its stops when opened via 'Save and backtest', but without them when picked from the Backtest list; the portfolio always applied them.

**What:** A builder strategy ran with its stops when opened via 'Save and backtest', but without them when picked from the Backtest list; the portfolio always applied them.

**Fix / consequence:** Fixed by one shared rule ([[D-074 One rule for builder risk settings in every tab|D-074]]); tests/test_integration.py checks Backtest, Robustness, Optimize and Portfolio agree.

**Evidence:** Full project audit, 2026-11-11.
