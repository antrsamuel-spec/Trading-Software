---
id: D-066
date: 2026-11-11
status: active
tags: [decision, phase-7]
---

# D-066: Builder indicators are precomputed, guarded by two checks

Index: [[DECISIONS]] · Decided 2026-11-11 · Phase: [[Phase 7 - Strategy Builder]]

> **In plain words:** Indicators are calculated once before a backtest for speed; two automatic checks make sure none of them can see the future.

**Decision:** Builder strategies get a `prepare(bars, contract)` call from the engine and compute every indicator once. Safe only because (1) a test checks EVERY catalogue indicator is causal (values before bar k identical when the future is removed or replaced), and (2) every builder backtest re-runs on truncated and mirrored data at three cut points and shows the result; a failure puts a warning at the top. A negative-control test proves a deliberately non-causal indicator is caught.

**Why:** Computing indicators bar by bar inside the strategy would be O(n^2) and too slow for the optimizer.
