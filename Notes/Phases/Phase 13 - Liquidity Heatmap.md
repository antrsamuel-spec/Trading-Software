---
tags: [phase]
phase: 13
---

# Phase 13 - Liquidity Heatmap

Up: [[Index]] · Session: [[2026-11-30 S18 Heatmap and chart layouts]] · Verification: [[2026-11-30 S18 Verification]] · Plain English: [[PE-28 The liquidity heatmap]] · Decision: [[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]]

> **In plain words:** the candle chart can now show where buy and sell orders were waiting: a colour layer behind the candles, brighter where more orders sat.

## What works (verified)
- **Order book (live)** for every crypto market: a snapshot every 10 s while the chart shows it, averaged per minute, kept 7 days in the browser; the current book as a profile at the right edge
- **Depth bands (history)** from Binance's daily archive, up to 14 days back, checksum-verified, loading newest first
- Hover readout, colour key, status line with recorded minutes and loading days, warnings, Academy lesson with a tour stop
- 12 Python tests (native and inside Pyodide), 5 frontend tests, browser checks for sampling, profile pixels, engine cells, other coins, bands, hover and switching off

## Limits
- Nothing is recorded while no chart shows the order-book heatmap; the 1,000 levels cover only a few tenths of a percent around the price for busy markets ([[F-069 There is no free history of the full order book|F-069]])
- The archive bands are coarse and drawn around the typical price, not the exact price Binance measured from; today's file comes tomorrow
- Display only: backtests, the builder and the signal lab do not use it
- Candle chart only (not the footprint chart)

## Files
`src/tradinglab/orderflow/heatmap.py`, `src/tradinglab/api/heatmap_routes.py`, `api/app.py` (wiring), `tests/test_heatmap.py`; `frontend/src/chart/heatmapLayer.ts`, `components/HeatmapPanel.tsx`, `ChartTab.tsx`, `PriceChart.tsx`, `api.ts`, `styles.css`, `heatmap.test.ts`; lesson `academy/lessons/p3-7-heatmap.lesson`; legal texts 06, 07, 08 and `config/legal.toml` (privacy 2.1); `scripts/ui_check.mjs`.
