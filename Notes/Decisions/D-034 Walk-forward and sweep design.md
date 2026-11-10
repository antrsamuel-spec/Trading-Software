---
id: D-034
date: 2026-11-10
status: active
tags: [decision]
---

# D-034: Walk-forward and sweep design

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Testing settings on the data they were chosen from flatters them, so the tool always shows how the same settings did on data they never saw.

**Decision:** Train/test split uses the first share of bars to choose and the rest to test, warmed up on the training bars. Walk-forward cuts data into folds + 3 equal parts; each fold chooses on 3 parts and tests on the next. Sweeps are capped at 60 combinations and always show in-sample beside out-of-sample, with the overfitting warning.

**Why:** Required by the brief. A fixed 3:1 ratio keeps the method simple to explain; the cap keeps a run under a minute.

**Notes:** Folds are rolling, not anchored; anchored walk-forward could be added later.
