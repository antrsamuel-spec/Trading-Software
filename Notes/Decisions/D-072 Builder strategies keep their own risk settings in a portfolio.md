---
id: D-072
date: 2026-11-11
status: superseded
tags: [decision, phase-8]
---

# D-072: Builder strategies keep their own risk settings in a portfolio

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 8 - Portfolio Backtesting]]

> **In plain words:** A strategy you built keeps its stops and sizing when you put it in a portfolio.

**Decision:** If a leg is a builder strategy and the leg has no risk settings of its own, the definition's risk settings are applied. A test checks the leg's result fingerprint equals the same backtest run alone.

**Why:** Otherwise a portfolio would test a different strategy than the one you built.

**Superseded:** by [[D-074 One rule for builder risk settings in every tab|D-074]] (the rule now applies in every tab).
