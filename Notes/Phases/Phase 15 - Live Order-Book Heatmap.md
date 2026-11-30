---
tags: [phase]
phase: 15
---

# Phase 15 - Live Order-Book Heatmap

Up: [[Index]] · Session: [[2026-11-30 S18 Heatmap and chart layouts]] · Verification: [[2026-11-30 S18 Verification]] · Plain English: [[PE-30 The live order-book heatmap]] · Decision: [[D-098 Live order-book heatmap|D-098]]

> **In plain words:** a live picture of Binance's order book over time, with trades as bubbles, as its own chart type.

## What works (verified)
- Chart type "Live heatmap (order book)" in every chart of the layout; crypto markets
- Local order book from snapshot + 100 ms stream with gap detection; trades from the aggregated-trade stream
- Half-second columns, best bid/ask lines, trade circles, "Book now" bars, price and time axes, hover readout
- Zoom (time and price), pan, Follow live; Contrast, Rows and Trades controls, remembered per chart
- Two charts of the same market share one connection and recording
- 12 new frontend tests; 10 browser checks (see verification)

## Limits
- Starts empty: no free history of the full book (F-069); kept in memory for the visit, up to 4 hours, never saved
- Beyond the first 1,000 levels only changed orders are known (drawn fainter)
- Iceberg orders, stop orders and other venues are invisible: it is Binance's futures book only
- Not used by backtests

## Files
`frontend/src/live/orderBook.ts`, `live/heatStore.ts`, `live/feed.ts`, `chart/liveHeatmap.ts`, `components/LiveHeatmapPanel.tsx`, `components/ChartTab.tsx` (chart type), `components/DataSelector.tsx` (symbol only), `chart/layouts.ts` (live settings), `theme.ts` (`heatRamp`, `--heat-ramp`), `format.ts` (`formatClock`), `api.ts` and `src/tradinglab/api/app.py` (`binance_symbol` in the market list), `styles.css`, `liveHeatmap.test.ts`; lesson `academy/lessons/p3-7-heatmap.lesson`; legal texts 06 and 08, `config/legal.toml` (privacy 2.2); CSP in `src/tradinglab/legal.py` and `frontend/vercel.json`; `scripts/ui_check.mjs`.
