---
tags: [phase]
phase: 25
---

# Phase 25 - Quant Statistics

Up: [[Index]] · Decision: [[D-111 Quant 2 statistics and inference|D-111]] · Session: [[2026-12-10 S28 Quant statistics]] · Plain English: [[PE-42 Telling skill from luck]]

> **In plain words:** part 2 of 7 of the quant track: statistics for judging backtests, with exercises that run in the browser.

Branch `phase-25-quant-statistics`, built on `phase-24-quant-foundations`.

## Content
10 lessons (Q2.1-Q2.10, about 226 minutes), 21 Python exercises, 6 new drills, a final test (18 questions + 8 drills).

## Verification
- `run.py test`: 637 Python and 159 frontend tests passed. Includes the exercise tests (43 in total, each solution passes, each starter fails, each assert has a hint) and a strict KaTeX render of every formula. The tests caught one wrong check of mine (it expected the standard deviation to grow more than tenfold after five bad ticks; it grows about eightfold) and a drill whose tolerance accepted wrong answers. Both fixed.
- `pyodide_tests.mjs tests/test_academy_exercises.py`: 43 passed under Pyodide.
- Browser check of start-up plus both Quant sections, 10 of 10 passed: Quant 2 section with 10 lessons placed after Quant 1; the multiple-testing exercise's solution passes in the browser's Python; Quant 1 checks still pass; no browser errors. Screenshot looked at.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified statistician or quant (Needs Owner).
- No plots in exercises. Exercises check numbers, not explanations.
- Quant 3-7 not built.
