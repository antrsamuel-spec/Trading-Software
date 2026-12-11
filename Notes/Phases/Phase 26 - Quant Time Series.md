---
tags: [phase]
phase: 26
---

# Phase 26 - Quant Time Series

Up: [[Index]] · Decision: [[D-112 Quant 3 time series|D-112]] · Session: [[2026-12-10 S29 Quant time series]] · Plain English: [[PE-43 Markets as sequences]]

> **In plain words:** part 3 of 7 of the quant track: time series, with exercises that run in the browser.

Branch `phase-26-quant-time-series`, built on `phase-25-quant-statistics`.

## Content
10 lessons (Q3.1-Q3.10, about 224 minutes), 20 Python exercises, 6 new drills, a final test (18 questions + 8 drills).

## Verification
- `run.py test`: 657 Python and 160 frontend tests passed (63 exercise tests across Quant 1-3; strict KaTeX render of every formula).
- The tests caught four of my own mistakes, all fixed: a GARCH drill could produce persistence exactly 1 (no long-run level, answer NaN); a CUSUM check used settings with far too many false alarms (measured 83 %; now 9 % with k = 0.2, h = 12); a seasonality check was tighter than its own noise; a quiz explanation was too short.
- `pyodide_tests.mjs tests/test_academy_exercises.py`: 63 passed under Pyodide.
- Browser check of start-up plus the three Quant sections, 12 of 12 passed: Quant 3 section with 10 lessons after Quant 2; the GARCH grid fit passes in the browser's Python in 0.3 s; no browser errors. Screenshot looked at.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner).
- No real market data in exercises: all simulated, so results are exact and reproducible but cleaner than reality.
- Quant 4-7 not built.
