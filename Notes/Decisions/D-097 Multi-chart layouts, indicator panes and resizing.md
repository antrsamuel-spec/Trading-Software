---
id: D-097
date: 2026-11-30
status: active
tags: [decision, chart, interface]
---

# D-097: Multi-chart layouts, indicator panes and resizing

Index: [[DECISIONS]] · Decided 2026-11-30 · Plain English: [[PE-29 Several charts and resizable indicators]] · Phase: [[Phase 14 - Chart Layouts and Indicators]]

> **In plain words:** the Chart tab can show up to four charts at once. You can drag the lines between them, add indicators such as RSI in their own strips below the price, and drag those strips taller or shorter. The app remembers how you left it.

**Owner request (2026-11-30):** "what would it take to add a heatmap. Is it possible, if yes, implement it in a way that works together good with the others. Also, add a feature to have multiple charts and layouts and resize them, resize the different indicators on the charts like rsi as well, etc."

**Decision:**
- **Layouts:** six presets as split trees (`frontend/src/chart/layouts.ts`): one chart; two side by side; two stacked; one large + two stacked; three side by side; two by two. Up to **four** charts: each chart polls its own bars, so more would slow the in-browser engine (one worker, requests one after another) and Binance's request budget.
- **Each chart is independent** (`ChartPanel` in `ChartTab.tsx`): market, timeframe, range, chart type (candles or footprint), gamma levels, heatmap and indicators. "Same market in all charts" changes the market everywhere while each keeps its timeframe (multi-timeframe analysis). "Enlarge" shows one chart alone; the others keep their settings.
- **Short toolbars in small charts:** with more than one chart, each shows only market, timeframe, indicators, freshness and Enlarge; "More settings" reveals chart type, range, source, gamma and heatmap; footers shrink to one line (added after the first browser check showed four-line toolbars, see [[2026-11-30 S18 Verification]]).
- **Resizing charts** (since [[D-130 Panels and charts in a free arrangement|D-130]] panels are arranged freely; `SplitView.tsx` is gone)**:** draggable dividers (`components/SplitView.tsx`, pointer events: mouse, pen and touch); a chart cannot shrink below 12 % of its split; double-click a divider or "Equal sizes" to reset. On narrow screens (< 720 px) charts stack.
- **Indicators on the chart** (`chart/indicators.ts`, menu `components/IndicatorMenu.tsx`): overlays SMA, EMA, Bollinger bands, VWAP (restarts each UTC day for crypto); panes volume, RSI, MACD, ATR, stochastic, with editable parameters (clamped to sensible ranges), up to 8 per chart. Same causal maths as the Academy demos (a unit test checks that adding later bars never changes earlier values). RSI 30/70 and stochastic 20/80 guide lines; bounded indicators on a fixed 0-100 scale; a label with the current or hovered value at the top of each pane; overlay values in the readout.
- **Resizing panes:** lightweight-charts' own pane dividers (`layout.panes.enableResize`), styled from the theme. After a drag the heights are stored as stretch factors by indicator id, so they survive reloads and added or removed indicators.
- **Volume** became an ordinary indicator (on by default, can be removed); the chart without indicators looks as before.
- **Saved per browser:** local storage key `chart.workspace.v1` (layout, sizes, each chart's settings), validated on load (unknown indicators dropped, numbers clamped, missing charts from defaults). Listed on the storage page and deleted by "Clear all data stored by this site".
- **Element ids:** the first chart keeps the plain ids (`chart`, `readout`, `symbol`, ...) that `scripts/ui_check.mjs` and the Academy tours use; charts 2 to 4 prefix them with `c2-` ... `c4-` (`frontend/src/ids.ts`, `usePid()`), also inside the footprint, gamma and heatmap panels.
- **Academy:** a demonstration plays in the first chart and enlarges it when several are shown. New lesson [[AC 2.5 Several charts, indicators and resizing]].
- **Display only:** chart indicators never feed a backtest; strategies keep using the Builder's engine-side indicators.

**Alternatives rejected:**
- *Free-form drag-and-drop docking* (any number of panels anywhere): much more code and easy to get lost in; six presets cover the common setups.
- *Computing chart indicators in the Python engine:* an extra request per chart and indicator; the TypeScript versions are already tested against the Academy's.
- *Synchronised crosshair and scrolling across charts:* charts with different timeframes do not share bar positions; left for later if wanted.
