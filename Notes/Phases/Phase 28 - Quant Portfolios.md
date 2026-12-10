---
tags: [phase]
phase: 28
---

# Phase 28 - Quant Portfolios

Up: [[Index]] · Decision: [[D-114 Quant 5 portfolios and risk|D-114]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]] · Session: [[2026-12-10 S31 Quant portfolios]] · Plain English: [[PE-45 Combining strategies and surviving bad days]]

> **In plain words:** part 5 of 7 of the quant track, portfolios and risk, in a deeper format with problems to solve by hand.

Branch `phase-28-quant-portfolios`, built on `phase-27-quant-derivatives`.

## Content
10 lessons (Q5.1-Q5.10, 525 minutes of study time), 29 Python exercises, 40 hand problems with worked solutions, 6 new drills, a final test (18 questions + 8 drills).

## Verification
- `run.py test`: 705 Python and 162 frontend tests passed (111 exercise tests across Quant 1-5; strict KaTeX render of every formula; Quant 5 must have hand problems and at least 45 minutes per lesson).
- The tests and my own simulations caught several mistakes of mine, all fixed before commit:
  - two wrong claims in the lesson text: halving the Sharpe ratio "doubles" drawdowns (true only over very long horizons; over ten years about a quarter deeper), and full Kelly's 50 % chance of halving (true for the starting capital, not for a running peak);
  - drawdown-limit and hedging checks that did not hold;
  - a confusing equal-Sharpe construction;
  - two exercise ids that clashed with Quant 1.
- `pyodide_tests.mjs tests/test_academy_exercises.py`: 111 passed under Pyodide.
- Browser check of start-up plus the five Quant sections, 17 of 17 passed: Quant 5 section after Quant 4; the hand problems appear with their solutions closed; the drawdown simulation passes in the browser's Python in 1.1 s; no browser errors. Screenshot looked at.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner).
- Quant 1-4 still use the shorter format (F-077).
- Simulated data only. Quant 6-7 not built.
