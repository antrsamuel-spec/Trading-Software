---
id: D-107
date: 2026-12-08
status: active
tags: [decision, chart]
---

# D-107: Chart style and live prices

Index: [[DECISIONS]] · Plain English: [[PE-37 Chart style and live prices]] · Phase: [[Phase 21 - Chart Style and Live Prices]]

> **In plain words:** each chart can look the way you like, and live prices sit in the top bar.

- Per chart, remembered: candles, hollow candles or Heikin-Ashi; price, logarithmic or percent scale; magnet; grid; a Fit button.
- Heikin-Ashi is display only: the readout shows real prices, backtests never see it.
- Top bar: live prices (Binance mini-ticker, one connection) for the charted markets plus BTC, ETH, SOL; 24-hour change; click to chart. The browser tab shows the first price.
- The price bar waits 3 s before reconnecting after a layout change: reconnecting at once made multi-chart layouts fail to load in the browser check (two runs; passed with the bar off and with the delay).
