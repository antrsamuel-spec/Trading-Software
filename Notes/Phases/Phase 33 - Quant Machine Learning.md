---
tags: [phase]
phase: 33
---

# Phase 33 - Quant Machine Learning

Up: [[Index]] · Decision: [[D-119 Quant 6 machine learning|D-119]] · Session: [[2026-12-11 S36 Quant machine learning]] · Plain English: [[PE-50 Machine learning without fooling yourself]]

> **In plain words:** part 6 of 7 of the quant track, machine learning, in the deeper format.

Branch `phase-33-quant-ml`, built on `phase-32-quant4-deeper`.

## Content
10 lessons (Q6.1-Q6.10, 504 minutes), 30 Python exercises, 40 hand problems with worked solutions, 6 new drills, a final test (18 questions + 8 drills).

## Verification
- Exercise tests: 181 passed in CPython and 181 under Pyodide (30 new).
- Two checks of mine were wrong at first and were adjusted:
  - a coin-flip position pays about 8 times (not 10) the costs of a slow one;
  - a learning rate of 0.6 does not blow up SGD on that data (1.5 does).
- Every number in the text recomputed by script (haircut 1.5 → 0.31, IC t 1.0, IR 0.57/1.8, log losses, 385 network parameters).
- One sentence with unsupported regime levels softened.
- App statements checked in code: Signal lab IC formula, Robustness trial count, the Optimize tab passing its number of settings, walk-forward evaluation.
- `run.py test`: 775 Python and 167 frontend tests passed.
- Browser check of start-up plus all Quant sections, 24 of 24 passed: Quant 6 section after Quant 5; hand solutions closed; the CSCV exercise passes in the browser's Python (0.3 s); no browser errors. Screenshot looked at. The Quant 5 order check now accepts later sections.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner). Quant 7 not built.
