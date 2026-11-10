---
id: D-060
date: 2026-11-10
status: active
tags: [decision, phase-5]
---

# D-060: Gamma levels are not backtested

Index: [[DECISIONS]] · Decided 2026-11-10 · Phase: [[Phase 5 - Order-flow Strategies]]

> **In plain words:** The gamma lines can't be tested on the past, because nobody gives away old options data.

**Decision:** Deribit's free API gives only the current snapshot of open interest; there is no free history. Backtesting gamma levels would require recording snapshots over months, or paid history. Not built; offered as an option in [[Needs Owner]].

**Why:** A backtest on data that didn't exist at the time would be look-ahead by construction.
