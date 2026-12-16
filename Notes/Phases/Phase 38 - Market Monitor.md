---
tags: [phase]
phase: 38
---

# Phase 38 - Market Monitor

Up: [[Index]] · Decision: [[D-124 Market monitor and fluid charts|D-124]] · Session: [[2026-12-16 S41 Market monitor]] · Plain English: [[PE-55 The whole market at a glance]]

> **In plain words:** a map and a sector table of the whole market, several watchlists, smoother charts, and a clean-up of everything that was shown twice.

Branch `phase-38-market-monitor`, built on `main`.

## What changed
- **MAP**, **SECT**, named watchlists in **W**, sectors in **MOST**, alarms at a distance in **ALRT**.
- **Live charts:** candles, volume, indicator ends and price scale flow; the live heatmap moves over to a new price instead of jumping.
- **Duplicates removed:** table in [[D-124 Market monitor and fluid charts|D-124]].
- **Fixed on the way:** the footprint and the order-flow backtest no longer fail while Binance is late with a day's file ([[F-079 Binance publishes exact trade files later than before|F-079]]).
- **Academy:** new lesson "The whole market at a glance"; three lessons updated.
- **Storage page** names the watchlists; privacy version 2.8. An existing watchlist is kept as "My list".

## Verification
- **Unit tests:** 805 Python and 214 frontend tests passed; in the browser's Python 804 passed, 1 skipped.
- **Full `ui_check.mjs`:** all 353 checks passed (16 December 2026, about 06:00 UTC). An earlier run the same morning stopped partway: it found F-079 and some checks that still expected removed labels.
- **Motion, measured in Chrome over 25 seconds of a quiet market:** the price label moved in unbroken runs of up to 22 screen frames.
- **Found in screenshots, now fixed:** the sector table was wider than its panel; text was too wide for some tiles; the alarm bell moved when the price strip was gone.

## Limits
- Tested with Chrome on Windows. Phones and other browsers were not tested.
- A chart can only draw whole pixels: in a very quiet market the candle itself barely moves, while the price label does.
- The numbers in a footprint chart still change twice a second.
- Sectors depend on the exchange's categories; 100 of 520 markets have no telling category and are under "Other" (counted on 16 December 2026).
