---
tags: [phase]
phase: 30
---

# Phase 30 - Quant 2 Deeper

Up: [[Index]] · Decision: [[D-116 Quant 2 deeper format|D-116]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]] · Session: [[2026-12-10 S33 Quant 2 deeper]] · Plain English: [[PE-47 The statistics lessons got deeper]]

> **In plain words:** the statistics part of the quant track was rewritten into the longer format with worked examples and paper problems.

Branch `phase-30-quant2-deeper`, built on `phase-29-quant1-deeper`.

## Content
10 worked-example steps, 10 new exercises, 40 hand problems with worked solutions; 465 minutes of study time (was 226).

## Verification
- Exercise tests: 131 passed in CPython and 131 under Pyodide.
- Every number in the new text recomputed by script (likelihoods, p-value 0.19, power 26 %, Sharpe standard error, Beta(40, 30) probability 89 %, expected maximum 2.51, peeking 19 % with ten looks, MDE 0.19 R). One rounding corrected (574 → about 575 trades).
- `run.py test`: 725 Python and 164 frontend tests passed.
- Browser check of start-up plus all Quant sections, 19 of 19 passed, including the new Quant 2 exercise in the browser's Python (0.3 s). My first version of that check failed because "Show solution" unlocks only after a first try; the check now tries first. No browser errors.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner). Quant 3-4 still to upgrade.
