---
id: D-036
date: 2026-11-10
status: active
tags: [decision]
---

# D-036: Reproducibility fingerprint and pinned re-runs

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Each result gets a unique code built from everything that went into it. Same code means same inputs, and the tool shows when two runs match exactly.

**Decision:** Every result carries a SHA-256 fingerprint of the bars, strategy, settings, costs and engine version. 'Re-run on the same data' sends the exact start and end of the first run, so the comparison can't drift as new bars arrive. The last 20 results stay in memory for CSV download.

**Why:** Constraint 4 requires identical results for identical inputs, and the brief asks for proof across two runs.

**Notes:** The CSV link expires after 20 newer backtests or a server restart; run it again to get it back.
