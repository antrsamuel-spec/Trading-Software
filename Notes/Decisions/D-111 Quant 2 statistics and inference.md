---
id: D-111
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-111: Quant 2, statistics and inference

Index: [[DECISIONS]] · Plain English: [[PE-42 Telling skill from luck]] · Phase: [[Phase 25 - Quant Statistics]] · Builds on: [[D-110 Quant track with Python exercises|D-110]]

> **In plain words:** part 2 of the quant track teaches how to tell whether a backtest shows skill or luck.

**Owner request (2026-12-10):** "go ahead with quant 2".

**Decisions:**
- Track `q2` "Statistics and inference", 10 lessons (Q2.1-Q2.10): estimators, maximum likelihood, hypothesis tests and power, bootstrap and permutation tests, regression, regression traps (Newey-West, spurious regression), multiple testing (Holm, Benjamini-Hochberg, expected maximum Sharpe, deflated Sharpe), Bayesian shrinkage, robust statistics and the Hill estimator, test design (sample size, peeking).
- Exercises use only numpy and the standard library (`statistics.NormalDist` for the normal distribution), no scipy: nothing new to load in the browser.
- Six new drills (`p-value`, `conf-int`, `bonferroni`, `beta`, `shrink`, `sample-size`). `normCdf` in `drills.ts` (Abramowitz-Stegun, error below 1e-7) for the p-value drill.
- Final test `exams/q2.exam`: 18 questions plus 8 drills.
- Every simulation check uses a fixed seed, so it gives the same result in CPython and Pyodide.

**Not claimed:** that the content was reviewed by a qualified statistician (Needs Owner).
