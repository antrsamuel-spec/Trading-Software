---
tags: [phase]
phase: 53
---

# Phase 53 - Footprint Numbers

Up: [[Index]] · Decision: [[D-139 Footprint numbers from further out|D-139]] · Session: [[2026-12-20 S56 Footprint numbers and the account region]] · Plain English: [[PE-70 Numbers from further out]]

> **In plain words:** the numbers inside footprint candles show from much further out.

Branch `phase-53-footprint`.

## What changed
- `frontend/src/chart/footprintLayer.ts`: row combining, one number size, full, rounded or delta numbers, imbalance colours, paler cells with numbers.
- `frontend/src/footprintGrid.ts`: `tight`, `mergeFactor`, `mergeRows`, `imbalances` (tested in `logic.test.ts`).
- `frontend/src/components/PriceChart.tsx`: readout **Rows of** (`fp-rows`), POC and hovered row as drawn.
- Lesson [[AC 3.13 The footprint - every button and number]].
- Privacy policy 2.17: Supabase stores account data in Frankfurt (AWS eu-central-1), as the owner reported.

| Width of a candle | Before | Now |
|---|---|---|
| Numbers from | about 74 pixels | about 28 pixels (delta per row), about 38 pixels (sold × bought) |
| Rows too thin | numbers hidden | rows combined |

## Verification
- Frontend tests: 329 passed (4 new). Type check passed.
- Browser, live BTC 5m: sold × bought at 52, 47, 42 and 38 pixels per candle, delta per row at 34 and 28 pixels (screenshots looked at).
- **Full `ui_check.mjs`:** 517 checks: 516 passed, 1 failed. The failing one was the new delta-per-row check, which read the readout while the mouse was over an older candle whose trades were not loaded yet. The check now reads it with the mouse away; that part was re-run in the browser and both new footprint checks pass. No JavaScript errors.

## Limits
- The width limits depend on the numbers on screen: very large or very small volumes need more room.
- The row size used for strategy tests is unchanged; combining is only on screen.
