---
id: D-131
date: 2026-12-17
status: active
tags: [decision, ui, orderflow]
---

# D-131: One design, one chart

Index: [[DECISIONS]] · Plain English: [[PE-62 One chart, four views]] · Phase: [[Phase 45 - One Design]] · Changes [[D-048 Footprint candles drawn inside the chart|D-048]], [[D-109 Live footprint|D-109]] and the names of [[D-121 Chart names and one floating drawing bar|D-121]] · Previous: [[D-130 Panels and charts in a free arrangement|D-130]]

> **In plain words:** every chart has the same bar, short names, and the footprint is now the normal live chart with the trades inside its candles.

**Reason:** owner request: a professional layout that is one unit, clearer names, no historical footprint, and a footprint that works like the candle chart.

| Choice | Why |
|---|---|
| Four chart types: Candles, Footprint, Orderbook, Heatmap | One short name each (before: live ladder + trades, live order-book heatmap) |
| "Candles + order-book history" became the indicator **Orderbook profile** | It adds something to a candle chart, so it belongs with the indicators. The old name "orderbook candle chart" was read as this one |
| The footprint is drawn on the candle chart itself | Same timeframes, indicators, drawings, live candle and zoom; no second chart to learn |
| Past days of footprint removed from the app | Not needed for live trading (owner). Backtests with order flow still load whole past days |
| Trades load for the last 24 hours at most, more on scrolling back | Binance's live feed is slow: a busy BTC hour takes minutes. Older candles stay plain |
| The newest ten minutes load first on 1m, 5m and 15m | The chart is usable within seconds |
| A candle opens into rows only when all its trades are there | Half a candle would look like a finished one ([[F-086 A half-loaded footprint candle looked complete|F-086]]) |
| About five rows for a usual candle | The numbers must be readable on a laptop screen |
| One bar per chart; everything else in **Settings** | Every chart looks alike and the candles get the room |
| One line at the bottom of a chart; what does not fit is left out whole | Cut-off words looked broken |
