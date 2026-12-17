---
tags: [phase]
phase: 45
---

# Phase 45 - One Design

Up: [[Index]] · Decision: [[D-131 One design, one chart|D-131]] · Session: [[2026-12-17 S48 One design]] · Plain English: [[PE-62 One chart, four views]] · Findings: [[F-086 A half-loaded footprint candle looked complete|F-086]], [[F-087 The footprint was empty late in the hour|F-087]], [[F-088 Tables cut links in half|F-088]]

> **In plain words:** the app looks like one program, and the footprint is live in every timeframe.

Branch `phase-45-one-design`, built on `phase-44-free-panels`.

## What changed
- **Names:** Candles, Footprint, Orderbook, Heatmap, in the chart menu, the Terminal, the lessons and the legal texts. `ORDERBOOK` also works on the command line.
- **Footprint:** the candle chart with sold x bought inside each candle. Live, all timeframes from 1m to 1D, delta and cumulative delta as indicators, row size in Settings, all drawing tools.
- **Orderbook profile:** in Indicators.
- **Layout:** one top bar for the command line, prices, alarms and clock. One bar of the same height per chart or panel. Settings opens as a panel. Smaller charts show less, never cut words.
- **Resizing** (Phase 44) kept, and fitted to the new bar.
- **Academy:** 22 lessons updated; "Footprint settings" (3.12) rewritten.
- **Code:** `chart/footprintLayer.ts`, `live/useFootprint.ts`, `components/Pop.tsx` new; `FootprintPanel.tsx`, `FootprintChart.tsx`, `footprintSeries.ts` removed.

## Verification
- **Unit tests:** 302 frontend and 812 Python tests passed; the Python tests also passed inside Pyodide.
- **Full `ui_check.mjs`:** 480 checks passed, none failed (2026-12-17). Not checked: new US figures, because the bureau's 25 free questions of the day were used up.
- **Looked at:** screenshots of every tab and chart type, with one, four and eight charts, dark and light.

## Limits
- The footprint uses Binance's merged live trades: a few trades can land in the neighbouring candle.
- The 1D footprint covers today only (from midnight UTC).
- Scrolling far back in a busy market takes minutes per hour of trades, the first time.
- Not tested on a touch screen.
