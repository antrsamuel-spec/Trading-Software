---
id: F-069
date: 2026-11-30
area: data
tags: [finding, data, orderflow]
---

# F-069: There is no free history of the full order book

Index: [[Findings]] · Found 2026-11-30 · Decision: [[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]]

> **In plain words:** Binance shows its current order book for free, but it does not keep a free record of past order books. The only free history is a coarse daily summary, so detailed heatmaps can only start from the moment the app begins recording.

**What was checked (2026-11-30):**
- `GET https://fapi.binance.com/fapi/v1/depth?symbol=BTCUSDT&limit=1000`: 1,000 bid and 1,000 ask levels (the maximum). For BTC near 59,000 they spanned 58,870 to 59,134, about **±0.23 %** of the price. Weight 20 of the 2,400 per minute.
- `https://data.binance.vision/data/futures/um/daily/bookDepth/BTCUSDT/BTCUSDT-bookDepth-2026-11-28.zip` (550 KB, 34,560 rows): columns `timestamp, percentage, depth, notional`; a row for ±0.2, 1, 2, 3, 4 and 5 % **every 30 seconds**. The values are cumulative (everything within that distance). The file does not state the reference price.
- No free archive of full order-book snapshots or updates exists for Binance futures; commercial vendors sell it.

**Consequences:**
- Fine heatmap = record it yourself (the app samples while a chart shows it, keeps 7 days).
- History = the bands only: six per side, drawn around each bar's typical price, labelled coarse.
- Neither is used by backtests ([[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]]).
