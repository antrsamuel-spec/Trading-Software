---
tags: [phase]
phase: 57
---

# Phase 57 - Volume Profile

Up: [[Index]] · Decision: [[D-143 Volume at every price and the numbers behind a mark|D-143]] · Session: [[2026-12-21 S60 Volume profile and absorption numbers]] · Plain English: [[PE-74 Judging a price level by its numbers]] · Builds on: [[Phase 56 - Volume Nodes and Absorption]]

> **In plain words:** the chart now writes how much was traded at every price, and every absorption mark shows the numbers it is based on.

Branch `phase-57-volume-profile`.

## What was added
- **Volume profile** with HVN: `frontend/src/chart/volumeProfile.ts` (rows, point of control, value area, drawing); setting **Profile %**. The readout names the row under the mouse.
- **Absorption marks** with their numbers, and a card with all of them: `components/AbsorptionCard.tsx`, `brokenAfter` in `chart/volumeNodes.ts`.
- **Lessons:** [[AC 3.12 HVN and the volume profile]] and [[AC 3.14 Heavy absorption, and how to judge it]], each with a drawing, a live example on the chart (`hvn-levels`, `fp-absorption`), a practice task and a quiz; four new exam questions; two glossary words.
- Large amounts are written as millions and billions (`3.4M`), also in the footprint.
- Tables in lessons and legal texts: text on the left, long sentences wrap.

## Verification
- 879 Python tests and 351 frontend tests passed. No Python code changed, so the Pyodide run of phase 56 was not repeated.
- **Full `ui_check.mjs`:** 537 passed, 0 failed, no browser errors. US economy figures were not compared: the labour bureau's daily limit was used up.
- New checks: profile rows do not overlap and add up to at most 100 %; the bars are drawn and can be hidden; the numbers in a card fit together.

## Limits
- On candle charts the volume at a price is an estimate.
- A mark's "usual" uses the candles that are loaded, so it can change a little when older ones arrive.
- Nobody has tested here whether nodes or marks predict anything.
