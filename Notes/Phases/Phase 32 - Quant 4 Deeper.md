---
tags: [phase]
phase: 32
---

# Phase 32 - Quant 4 Deeper

Up: [[Index]] · Decision: [[D-118 Quant 4 deeper format|D-118]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]] · Session: [[2026-12-10 S35 Quant 4 deeper]] · Plain English: [[PE-49 The derivatives lessons got deeper]]

> **In plain words:** the derivatives part of the quant track was rewritten into the longer format; all five parts are now consistent.

Branch `phase-32-quant4-deeper`, built on `phase-31-quant3-deeper`.

## Content
10 worked-example steps, 10 new exercises, 40 hand problems with worked solutions; 460 minutes of study time (was 228).

## Verification
- Exercise tests: 151 passed in CPython and 151 under Pyodide. No check failed on the first run this time.
- Every number in the new text recomputed by script: touch probability 31.7 %, median 0.80 / mean 1.105, call 9.13 (rule of thumb 9.17), gamma 0.0173, theta −0.15 a day, break-even move 4.19, vol P&L 2.28, implied vol 81 %, control-variate error 0.047.
- `run.py test`: 745 Python and 166 frontend tests passed.
- Browser check of start-up plus all Quant sections, 21 of 21 passed, including the new Quant 4 simulation in the browser's Python. No browser errors.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner). Quant 6-7 not built.
