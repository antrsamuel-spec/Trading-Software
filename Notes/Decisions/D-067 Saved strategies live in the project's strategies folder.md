---
id: D-067
date: 2026-11-11
status: active
tags: [decision, phase-7]
---

# D-067: Saved strategies live in the project's strategies folder

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 7 - Strategy Builder]]

> **In plain words:** Your strategies are saved as files next to the code, so they're backed up and versioned with it.

**Decision:** One JSON file per strategy in `strategies/` (format 1, with saved_at). Written via a temporary file. `TRADING_STRATEGIES_DIR` overrides the folder (tests and the browser check use a scratch folder). Ids are restricted to lower-case letters, digits, '-' and '_' (no path tricks).

**Why:** Reproducibility: a backtest's strategy must be recoverable; git keeps its history.
