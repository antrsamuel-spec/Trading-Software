---
id: D-108
date: 2026-12-08
status: active
tags: [decision, chart]
---

# D-108: Drawings, alarms, shortcuts, setups, search prices

Index: [[DECISIONS]] · Plain English: [[PE-38 Drawing tools and alarms]] · Phase: [[Phase 22 - Pro Chart Tools]]

> **In plain words:** you can draw on charts, set price alarms with a sound, use keyboard shortcuts and save chart setups; the market search shows live prices.

- Search prices: one request to Binance's 24-hour ticker list (`fapi.binance.com`, already allowed), kept 30 s, reloaded while the search is open.
- Drawings (line, trend, box) belong to the market, not the chart, and are stored per market in `chart.drawings.v1`. Points are (time, price); time is placed between bars, so drawings line up on every timeframe.
- Alarms (`alarms.v1`) fire once when the live price reaches the level from the side it started on; a sound made in the browser (no file). They are checked only while the page is open. The price feed now carries the markets of the top bar and of the alarms on one connection.
- Shortcuts act on the chart clicked last, never while typing: 1–9 timeframe, / search, H T B A E tools, Esc, F fit, ? list.
- Setups (`chart.setups.v1`): timeframe, style and indicators. Built-in "Clean", "Scalping", "Swing" are labelled as starting points, not advice.
