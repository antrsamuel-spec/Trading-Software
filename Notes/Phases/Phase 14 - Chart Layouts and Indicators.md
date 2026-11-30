---
tags: [phase]
phase: 14
---

# Phase 14 - Chart Layouts and Indicators

Up: [[Index]] · Session: [[2026-11-30 S18 Heatmap and chart layouts]] · Verification: [[2026-11-30 S18 Verification]] · Plain English: [[PE-29 Several charts and resizable indicators]] · Decision: [[D-097 Multi-chart layouts, indicator panes and resizing|D-097]]

> **In plain words:** up to four charts on the Chart tab, each with its own coin, timeframe and indicators; drag the lines between charts and between indicator strips to resize them.

## What works (verified)
- Six layouts, up to four independent charts; dividers between charts drag to resize; "Equal sizes"; "Same market in all charts"; Enlarge / Back to layout
- Indicators: SMA, EMA, Bollinger bands, VWAP on the price; volume, RSI, MACD, ATR, stochastic in panes; settings editable; panes resize by dragging their divider
- Layout, sizes, indicators and pane heights remembered after a reload; cleared with the site data
- Heatmap, gamma levels and footprints work in every chart; ids unique across charts
- 9 new frontend tests; browser checks for indicators, pane resizing, layouts, linking, Enlarge and persistence

## Limits
- Four charts at most; each one loads its own data, so four charts take longer to fill than one
- No synchronised crosshair or scrolling between charts
- Chart indicators are for reading only (backtests use the Builder's)
- Footprint charts have no indicator panes

## Files
`frontend/src/chart/layouts.ts`, `chart/indicators.ts`, `ids.ts`, `components/ChartTab.tsx` (workspace and `ChartPanel`), `SplitView.tsx`, `IndicatorMenu.tsx`, `LayoutIcon.tsx`, `PriceChart.tsx` (indicator series and panes), `FootprintPanel.tsx`, `FootprintChart.tsx`, `GammaPanel.tsx`, `HeatmapPanel.tsx` (prefixed ids), `theme.ts` (pane dividers), `academy/demos.ts` (`stdev` exported), `legal/access.ts` (new storage key), `styles.css`, `layouts.test.ts`; lesson `academy/lessons/p2-5-chart-layouts.lesson`; legal text 07 (storage); `scripts/ui_check.mjs`.
