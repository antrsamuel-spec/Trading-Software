---
tags: [phase]
phase: 34
---

# Phase 34 - Quant Research Craft

Up: [[Index]] · Decision: [[D-120 Quant 7 research craft and microstructure|D-120]] · Session: [[2026-12-11 S37 Quant research craft]] · Plain English: [[PE-51 Turning knowledge into a research practice]]

> **In plain words:** part 7 of 7 of the quant track; the track is complete.

Branch `phase-34-quant-research`, built on `phase-33-quant-ml`.

## Content
10 lessons (Q7.1-Q7.10, 484 minutes), 30 Python exercises, 40 hand problems with worked solutions, 6 new drills, a final test (18 questions + 8 drills).

## Verification
- Exercise tests: 211 passed in CPython and 211 under Pyodide.
- Errors of mine caught and fixed:
  - the 95 % drawdown level for 200 trades at 0.1 R is about 19 R, not the 12 R I first wrote (text and check corrected);
  - a decay check expected exactly infinite half-life for a constant IC (floating-point slope);
  - an execution example overstated what spreading an order saves, and was rewritten;
  - two short quiz explanations;
  - two TypeScript strictness errors in drills.
- Every number in the text recomputed by script.
- `run.py test`: 805 Python and 168 frontend tests passed.
- Browser check of start-up plus all Quant sections, 27 of 27 passed: Quant 7 after Quant 6; hand solutions closed; the trade-sign simulation passes in the browser's Python (0.9 s); no browser errors. Screenshot looked at.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner).
