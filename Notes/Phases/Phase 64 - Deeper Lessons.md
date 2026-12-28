---
tags: [phase]
phase: 64
---

# Phase 64 - Deeper Lessons

Up: [[Index]] · Decision: [[D-158 A claim a lesson repeats is counted first|D-158]] · Session: [[2026-12-28 S67 Deeper lessons]] · Plain English: [[PE-81 Lessons that show their counting]] · Builds on: [[Phase 63 - Following Through]]

> **In plain words:** the eighteen shorter lessons about options, the economy, time of day and data files are now as thorough as the others, with real counts, more exercises and questions.

Branch `phase-64-deeper-lessons`, on top of phase 63.

## What was added

| Where | What |
|---|---|
| E2.1 to E2.7 (options) | Worked examples, counts on round prices, expiries, falling and rising volatility and the expected range |
| E3.1 to E3.9 (economy) | The jobs report's hour, real yields and the dollar against Bitcoin, the rate path's errors, the oil report |
| 6.15, 6.16 | Moving the clock; finding holes in a file |
| All eighteen | A Python exercise (6.15 and 6.16 a second one), questions with answers, "In short" |
| Engine | A refusal by Deribit is no longer blamed on the connection ([[F-123 A refused request was blamed on the connection\|F-123]]) |
| Website | One save of the stored files at a time ([[F-124 Two saves could run at once in the browser\|F-124]]) |

## Where the code is
- `frontend/src/academy/lessons/e1-*.lesson`, `e2-*.lesson`, `p6-15`, `p6-16`.
- `scripts/depth_study.py`: repeat the counts.
- `src/tradinglab/options/deribit.py`, `frontend/src/engine/worker.ts`.

## Verification
- Python: 1,104 passed. Browser version of Python: 1,102 passed, 2 skipped. Interface: 537 passed, no type errors. All new exercises run: solutions pass, starting code fails.
- Full browser check with the new lessons: 706 passed, 1 failed (the save warning, [[F-124 Two saves could run at once in the browser|F-124]]). It ran before the two fixes to the engine and the worker.
- Before the merge, with both fixes: full browser check 706 passed, 0 failed, including saved work surviving a reload. Not checked because their sources refused or showed nothing: ECON and COUN (BIS), the straits' ship numbers, file and tour (PortWatch), and the absorption card (no mark on the screen at that moment).
- Merged into `main` on 28 December 2026 with phases 59 to 63, on the owner's yes.

## Limits
- One study period (2022 to 2026) and two coins; the shares will differ in other years.
- The jobs report is taken to be on the first Friday; a few months it came on another day.
- The oil contract has existed since April 2026 only.
- Findings: [[F-122 What the tests of lesson claims showed|F-122]].
