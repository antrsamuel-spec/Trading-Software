---
tags: [phase]
phase: 24
---

# Phase 24 - Quant Foundations

Up: [[Index]] · Decision: [[D-110 Quant track with Python exercises|D-110]] · Session: [[2026-12-10 S27 Quant foundations]] · Plain English: [[PE-41 Quant maths foundations]]

> **In plain words:** part 1 of 7 of the quant track: the maths, with exercises that run in the browser.

Branch `phase-24-quant-foundations`, built on `phase-23-live-footprint` (which includes the black-screen fix).

## Content
10 lessons (Q1.1-Q1.10, about 210 minutes), 21 Python exercises, 8 new practice drills, a final test (18 questions + 8 drills).

## Verification
- `run.py test`: 616 Python and 158 frontend tests passed. Includes 22 exercise tests (each solution passes and each starter fails) and a strict KaTeX render of every formula. The tests caught one wrong check (Bayes exercise) and a regex bug in inline maths; both fixed.
- `pyodide_tests.mjs tests/test_academy_exercises.py`: 22 passed under Pyodide.
- Browser check, start-up plus the new Quant section (2026-12-10), 8 of 8 passed: Quant section with 10 lessons, formulas drawn by KaTeX, starter runs and is told "not yet", solution passes and is marked solved, endless loop stopped after 15 s, lab restarts, research engine unaffected, no browser errors. Python started in about 2 s. Screenshots looked at.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant; the maths should be checked (Needs Owner).
- No plots in exercises yet (no plotting library in the browser engine).
- Exercises check numbers, not explanations; no tutor.
- Quant 2-7 not built.
