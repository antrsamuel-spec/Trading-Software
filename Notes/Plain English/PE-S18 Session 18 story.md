---
tags: [plain-english, session]
---

# Session 18 story

Up: [[Plain English Index]] · Technical: [[2026-11-30 S18 Heatmap and chart layouts]]

> **In plain words:** the chart can now show where buyers and sellers had orders waiting, and the Chart tab can show several charts with resizable indicator strips.

You asked whether a heatmap was possible. First I checked what Binance gives away for free: the current list of waiting orders, yes; a record of past lists, no, only a blurry daily summary. So the heatmap has two modes: a detailed one the app records itself while you watch, and a blurry one with two weeks of history. Both colour the chart's background, brighter where more orders waited. See [[PE-28 The liquidity heatmap]].

Then the Chart tab learned to show up to four charts at once, each with its own coin and timeframe. You can drag the lines between them to make one bigger, and add indicators such as RSI or MACD, each in its own strip under the price that you can also stretch by dragging. The app remembers your layout.

Then you explained you meant the kind of heatmap that dedicated order-book tools show: a moving picture of the order book itself. That is now its own chart type. It connects to Binance's live feed, redraws every half second, and shows waiting orders as glowing lines, trades as circles, and the book at this moment on the right. It starts empty and forgets everything when you close the page, because Binance offers no free history of the full book. See [[PE-30 The live order-book heatmap]].
