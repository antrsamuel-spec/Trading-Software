---
id: D-023
date: 2026-11-09
status: active
tags: [decision]
---

# D-023: Yahoo's own rolls are recorded and marked

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Places where Yahoo's own series jumps between contracts are marked so they aren't mistaken for real moves.

**Decision:** Rolls found inside Yahoo's continuous series go in `config/observed_rolls.toml`. The chart marks each with "jump is NOT a real move".

**Why:** The default chart contains a 67.5-point ES jump and a 294-point NQ jump that are contract switches, not market moves ([[F-006 Yahoo rolled ES=F and NQ=F on 2026-09-14]]). A student or a backtest would otherwise read them as real.

**How rows are found:** `scripts/find_yahoo_rolls.py` prints candidate rows, which are pasted in after checking. It only finds rolls into contracts Yahoo still lists.
