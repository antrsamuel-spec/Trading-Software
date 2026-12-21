---
tags: [phase]
phase: 56
---

# Phase 56 - Volume Nodes and Absorption

Up: [[Index]] · Decision: [[D-142 High volume nodes and heavy absorption|D-142]] · Session: [[2026-12-21 S59 Volume nodes, absorption and a review]] · Plain English: [[PE-73 Where the most was traded]]

> **In plain words:** two new chart indicators show where most of the trading happened and where heavy selling or buying was soaked up.

Branch `phase-56-volume-nodes`.

## What was added
- **HVN** and **Heavy absorption** under Indicators: `frontend/src/chart/volumeNodes.ts` (calculation and drawing), `indicators.ts`, `IndicatorMenu.tsx`, `PriceChart.tsx`.
- **Builder and signal lab:** HVN (Volume) and Heavy absorption (Order flow): `src/tradinglab/builder/volume_nodes.py`, `indicators.py`, `orderflow/features.py`; [[Indicator Catalogue]] updated (141 indicators).
- **Lessons:** [[AC 3.11 Point of control and volume at price]], [[AC 3.12 The footprint - every button and number]], [[AC 2.5 Several charts, indicators and resizing]]; glossary entry.

## Fixed after looking over the app
- The sign-in and start pages showed a scroll bar although everything fitted: the earth was taller than the page.
- The first sentence of several pages was cut off with "…", in Backtest in the middle of its caution. It is now shown in full.
- **The file written by SAVE held the sign-in** ([[F-093 The saved file held the sign-in|F-093]]). It no longer does.
- History charts in the Terminal left half of an enlarged panel empty. They now fit the new size until somebody zooms (`chart/keepFitted.ts`).
- The line at the top of a chart ran over the price axis with many indicators. It now wraps before it.
- A test's result touched the first question; it has room now.
- In narrow charts the status at the top right lost its beginning. It now shortens at the end, and very narrow charts keep only the green dot.
- A panel that was being moved stayed "in the hand" when the mouse button was let go outside the window. The next movement without a button now ends the move and leaves everything where it was (`components/Tiles.tsx`).
- The times in the alarm lists and on the SAVE page ignored the time zone chosen at the top. They follow it now.
- Strike prices in the option chain used another font than the numbers beside them.
- Smaller ones: the remove buttons in the indicator menu line up; the notice about a locked rule no longer touches the text above it.

## Verification
- 879 Python tests, 878 of them also in Pyodide (1 skipped there), and 347 frontend tests passed.
- **Full `ui_check.mjs`:** 532 passed, 0 failed, no browser errors. US economy figures were not compared: the labour bureau's daily limit was used up.
- Earlier full runs did not pass. The first stopped at a mistake in a new check (no data source named). The second had 530 passes and 1 failure: the ECB's server took longer than two minutes for the euro yields (30 seconds measured on its own afterwards). The check now waits up to four minutes; it still requires the curve.
- Screenshots of the main pages were looked at: charts, footprint, terminal functions, news, Builder to Portfolio, Academy, Appearance, start page.

## Limits
- HVN on candle charts and in the Builder is an estimate.
- The row size on a footprint chart can differ from the one a strategy uses, so absorption marks can differ too.
- Absorption marks are a rule. Nobody has tested here whether they predict anything.
- A footprint loads at most 24 hours of trades, so marks go back no further.
