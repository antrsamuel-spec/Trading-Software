---
tags: [phase]
phase: 31
---

# Phase 31 - Quant 3 Deeper

Up: [[Index]] · Decision: [[D-117 Quant 3 deeper format|D-117]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]] · Session: [[2026-12-10 S34 Quant 3 deeper]] · Plain English: [[PE-48 The time-series lessons got deeper]]

> **In plain words:** the time-series part of the quant track was rewritten into the longer format with worked examples and paper problems.

Branch `phase-31-quant3-deeper`, built on `phase-30-quant2-deeper`.

## Content
10 worked-example steps, 10 new exercises, 40 hand problems with worked solutions; 462 minutes of study time (was 224).

## Verification
- Exercise tests: 141 passed in CPython and 141 under Pyodide.
- Two errors of mine caught and fixed:
  - the GARCH horizon check expected 6.05 % (a wrong hand estimate; the true value is 6.12 %);
  - a check message claimed a real 0.1 R edge passes a 100-trade window "about a quarter of the time"; simulated, it is 17 %, about one time in six.
- Every number in the new text recomputed by script: Ljung–Box 6.29, EWMA 2.29 %, GARCH 1.87 % and 34 days, Kalman gain 0.39, noise bias 3.35 % / 2.33 %, overfit out-of-sample R² about −7.7 %.
- `run.py test`: 735 Python and 165 frontend tests passed.
- Browser check of start-up plus all Quant sections, 20 of 20 passed, including the new Quant 3 simulation in the browser's Python (0.3 s). No browser errors.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner). Quant 4 still to upgrade.
