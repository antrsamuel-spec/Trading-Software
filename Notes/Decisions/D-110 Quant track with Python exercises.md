---
id: D-110
date: 2026-12-10
status: active
tags: [decision, academy]
---

# D-110: Quant track with Python exercises

Index: [[DECISIONS]] · Plain English: [[PE-41 Quant maths foundations]] · Phase: [[Phase 24 - Quant Foundations]]

> **In plain words:** the Academy gets a seven-part quant track, aimed at the level of paid quant courses such as the CQF. Part 1 (maths foundations) is built, with formulas and Python exercises that run and are marked in the browser.

**Owner request (2026-12-09):** compare the Academy with the CQF; if it cannot bring a beginner to a level where they can develop an edge, make it as close as possible to a course people pay 10-50 thousand dollars for.

**Assessment:** the core path (phases 1-7) is a solid trading course for discretionary order-flow work, but it has none of the mathematics, and only introductory statistics. Plan: Quant 1 maths, 2 statistics, 3 time series, 4 stochastic calculus and derivatives, 5 portfolios and risk, 6 machine learning, 7 research craft and microstructure.

**Decisions:**
- New track kind `quant` (curriculum.ts): its own section between the core path and electives; lessons numbered Q1.n.
- Formulas: KaTeX 0.19.1 (MIT), bundled with its fonts, loaded only when a formula is shown. Inline `\( \)`, displayed `$$`. Not `$`, which lessons use for prices. Notes in Obsidian get `$…$`.
- `:::exercise id Title` blocks with `~~~starter`, `~~~solution`, `~~~check`. They run in a **second Pyodide worker** (the "lab", numpy; pandas on demand), separate from the research engine, so an endless loop can be stopped (15 s) without touching the charts. Solved exercises are kept in `academy.v1` (no new storage key).
- `tests/test_academy_exercises.py`: every solution passes its checks, every starter fails, every assert has a hint. It runs under CPython and Pyodide. `quant.test.ts` renders every formula with KaTeX in strict mode.

**Not claimed:** that the track equals the CQF, or that finishing it gives anyone an edge. Not reviewed by a qualified quant yet (Needs Owner).
