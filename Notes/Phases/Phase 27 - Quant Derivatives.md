---
tags: [phase]
phase: 27
---

# Phase 27 - Quant Derivatives

Up: [[Index]] · Decision: [[D-113 Quant 4 stochastic calculus and derivatives|D-113]] · Session: [[2026-12-10 S30 Quant derivatives]] · Plain English: [[PE-44 How options and futures are priced]]

> **In plain words:** part 4 of 7 of the quant track: how derivatives are priced, with exercises that run in the browser.

Branch `phase-27-quant-derivatives`, built on `phase-26-quant-time-series`.

## Content
10 lessons (Q4.1-Q4.10, about 228 minutes), 19 Python exercises, 6 new drills, a final test (18 questions + 8 drills).

## Verification
- `run.py test`: 676 Python and 161 frontend tests passed (82 exercise tests across Quant 1-4; strict KaTeX render of every formula). Exercise checks compare the Black-Scholes prices with textbook values (10.4506 and 5.5735), the binomial tree with Black-Scholes, the Greeks with finite differences and Monte Carlo prices with the formula.
- The tests caught two quiz explanations that were too short; fixed. I also replaced a confusing theta check before running it.
- `pyodide_tests.mjs tests/test_academy_exercises.py`: 82 passed under Pyodide.
- Browser check of start-up plus the four Quant sections, 14 of 14 passed: Quant 4 section with 10 lessons after Quant 3; the delta-hedging simulation passes in the browser's Python in 0.3 s; no browser errors. Screenshot looked at.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner).
- Simulated data only; no live option chains in exercises.
- No models beyond Black-Scholes in depth (Heston, jumps and local volatility are only mentioned).
- Quant 5-7 not built.
