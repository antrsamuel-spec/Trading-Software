---
tags: [session]
date: 2026-11-30
---

# 2026-11-30 S18 Heatmap and chart layouts

Up: [[Index]] · Plain English: [[PE-S18 Session 18 story]] · Phases: [[Phase 13 - Liquidity Heatmap]] · [[Phase 14 - Chart Layouts and Indicators]] · [[Phase 15 - Live Order-Book Heatmap]] · Verification: [[2026-11-30 S18 Verification]]

> **In plain words:** the chart got a liquidity heatmap (where orders were waiting), and the Chart tab now shows up to four charts with indicators like RSI in panes you can resize. A live order-book heatmap (time to the right, price upwards, trades as circles) became its own chart type.

**Owner request:** "what would it take to add a heatmap. Is it possible, if yes, implement it in a way that works together good with the others. Also, add a feature to have multiple charts and layouts and resize them, resize the different indicators on the charts like rsi as well, etc."

**Done:**
1. **Is a heatmap possible?** Checked Binance's free sources first ([[F-069 There is no free history of the full order book|F-069]]): the live order book (1,000 levels a side) is free, a full-book history is not; the daily `bookDepth` archive gives six coarse bands per side every 30 s. Answer: yes, with a recorded fine heatmap plus a coarse historical one.
2. **Liquidity heatmap** ([[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]], [[Phase 13 - Liquidity Heatmap]]): `orderflow/heatmap.py`, `api/heatmap_routes.py`, `chart/heatmapLayer.ts`, `components/HeatmapPanel.tsx`; selector next to the gamma levels, hover readout, status line, current-book profile, lesson [[AC 3.6 The heatmap and the Orderbook profile - every button and colour]].
3. **Legal:** privacy policy names the order book (version 2.1), storage lists the recordings and their 7-day deletion, data sources name the order book and depth archive; [[LG-38 The liquidity heatmap - legal check|LG-38]]. No new host, CSP unchanged.
4. **Found while checking and fixed before commit:** the first archive-band colours were so strong that the candles were hard to read (opacity now at most 45 %); the chart credited Binance twice.
5. **Multi-chart layouts** ([[D-097 Multi-chart layouts, indicator panes and resizing|D-097]], [[Phase 14 - Chart Layouts and Indicators]]): six layouts with up to four charts, drag-to-resize dividers, "Same market in all charts", Enlarge, saved per browser; each chart has its own market, timeframe, type, gamma, heatmap and indicators.
6. **Chart indicators in resizable panes:** SMA, EMA, Bollinger bands, VWAP on the price; volume, RSI, MACD, ATR, stochastic in their own panes, resized by dragging, sizes remembered; lesson [[AC 2.5 Several charts, indicators and resizing]].
7. **Legal:** storage text lists the new browser key `chart.workspace.v1` ([[LG-38 The liquidity heatmap - legal check|LG-38]] update).

**Follow-up request:** "i mean heatmap like bookmaps heatmap"

8. **Checked Binance's live streams** ([[F-070 Binance futures streams moved to separate paths|F-070]]): order-book changes every 100 ms on `/public`, aggregated trades on `/market`; the old path sends no aggregated trades.
9. **Live order-book heatmap** ([[D-098 Live order-book heatmap|D-098]], [[Phase 15 - Live Order-Book Heatmap]]): chart type "Live heatmap (order book)": local order book from snapshot + stream, half-second columns, best bid/ask, trade circles, current book bars, zoom/pan/follow, contrast and row grouping; one shared connection per market; memory only. Lesson [[AC 3.6 The heatmap and the Orderbook profile - every button and colour]] extended.
10. **Legal:** new host `wss://fstream.binance.com` in the CSP and the privacy policy (2.2); [[LG-39 The live order-book heatmap - legal check|LG-39]].

**Branches:** `phase-13-heatmap`, then `phase-14-layouts` (built on it), then `phase-15-live-heatmap` (built on that). **Verification:** [[2026-11-30 S18 Verification]].
