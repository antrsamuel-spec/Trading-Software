---
tags: [phase]
phase: 29
---

# Phase 29 - Quant 1 Deeper

Up: [[Index]] · Decision: [[D-115 Quant 1 deeper format|D-115]] · Finding: [[F-077 Quant lessons too thin for mastery|F-077]] · Session: [[2026-12-10 S32 Quant 1 deeper]] · Plain English: [[PE-46 The maths lessons got deeper]]

> **In plain words:** the first quant part (maths) was rewritten into the longer format with worked examples and paper problems.

Branch `phase-29-quant1-deeper`, built on `phase-28-quant-portfolios`.

## Content
10 worked-example steps, 10 new exercises (31 in Quant 1), 40 hand problems with worked solutions, study time 465 minutes (was 210).

## Verification
- Exercise tests: 121 passed in CPython and 121 under Pyodide.
- One of my claims was wrong and the test caught it: antithetic variates do not "halve the error" for \( e^Z \); measured about 20 %. Text and check corrected.
- `run.py test`: 715 Python and 163 frontend tests passed.
- It first failed on an unrelated stale licence note: KaTeX (Phase 24) and its dependency commander were missing from LT 09. Regenerated with `node scripts/legal_texts.ts`.
- Browser check of start-up plus all Quant sections, 18 of 18 passed. This includes the new Quant 1 check: the worked step and its exercise are shown, and the hand solutions start closed. No browser errors. Screenshot looked at.
- Full browser check not rerun.

## Limits
- Not reviewed by a qualified quant (Needs Owner). Quant 2-4 still to upgrade.
