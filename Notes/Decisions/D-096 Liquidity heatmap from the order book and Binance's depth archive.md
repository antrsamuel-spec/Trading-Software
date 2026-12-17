---
id: D-096
date: 2026-11-30
status: active
tags: [decision, chart, orderflow, data]
---

# D-096: Liquidity heatmap from the order book and Binance's depth archive

Index: [[DECISIONS]] · Decided 2026-11-30 · Plain English: [[PE-28 The liquidity heatmap]] · Phase: [[Phase 13 - Liquidity Heatmap]] · Finding: [[F-069 There is no free history of the full order book|F-069]]

> **In plain words:** the chart can colour its background by how many orders were waiting at each price. Brighter means more waiting orders. There are two sources: the live order book, recorded while you watch, and Binance's coarse daily archive for the past two weeks.

**Owner request (2026-11-30):** "what would it take to add a heatmap. Is it possible, if yes, implement it in a way that works together good with the others. Also, add a feature to have multiple charts and layouts and resize them, resize the different indicators on the charts like rsi as well, etc."

**What "heatmap" means here:** a *liquidity* (order-book) heatmap, the kind order-flow traders use: price on the vertical axis, time on the horizontal, colour = resting limit orders. The app already had the trade side of order flow (footprints); the heatmap adds the waiting-orders side. The optimizer's parameter heatmap ([[Phase 6 - Robustness Lab]]) is unrelated and unchanged.

**Decision:**
- **Two sources, both free and public (Binance USD-M):**
  - **Order book (live):** `GET /fapi/v1/depth?limit=1000` (weight 20) every **10 s** while a candle chart shows it and the browser tab is in front. Grouped into the footprint row size (BTC $10, ETH $1, other coins about 0.02 % of the price), averaged per minute, stored per symbol and UTC day as CSV (`cache/book/<SYMBOL>/<day>.csv`), **kept 7 days**. A second request within 5 s reuses the last snapshot. Fine detail, but only from the moment someone watches ([[F-069 There is no free history of the full order book|F-069]]).
  - **Depth bands (history):** Binance's daily `bookDepth` archive on data.binance.vision (checksum-verified like every other archive file): about every 30 s, resting quantity and notional within ±0.2, 1, 2, 3, 4, 5 % of the price. The app takes differences between neighbouring levels (six bands per side), averages them per bar and draws them around the bar's typical price (H+L+C)/3, because the file does not say which price the percentages are measured from. At most the last **14 days**; 3 new days per request, newest first, so the visible end fills in first; today's file appears tomorrow.
- **Drawing:** a series primitive under the candles (`frontend/src/chart/heatmapLayer.ts`, zOrder bottom, like the session shading). Colour = USD per unit of price, scaled by the 97th percentile of the cells shown so one huge order does not wash out the rest; square-root curve; translucent accent colour (at most 45 % opacity) so candles stay readable, read from the theme palette at draw time ([[D-087 Layout templates and colour customisation|D-087]]). In book mode, the current book is drawn as a profile at the right edge (bids in the buyers' colour, asks in the sellers'); it disappears if no snapshot arrived for 60 s.
- **Fits with the rest:** a "Heatmap" selector on the candle chart next to the gamma levels; readout line "Heatmap: $X resting bids/asks p0–p1 (average)" on hover; status line with recorded minutes, retention, loading days and warnings; Academy lesson [[AC 3.6 The heatmap and the Orderbook profile - every button and colour]] with a tour stop on the selector; works for every crypto market; never shown under another market's name (same guard as [[F-066 A slow load left the previous coin's prices under the new coin's name|F-066]]).
- **Display only:** no strategy, the signal lab or a backtest reads it. The recorded history has gaps and the archive is coarse, so it would not be available equally for every bar (look-ahead and survivorship risk).
- **Endpoints:** `POST /api/heatmap/sample`, `GET /api/heatmap` (`src/tradinglab/api/heatmap_routes.py`, logic in `orderflow/heatmap.py`). Crypto only; other markets get a clear message.
- **No new host:** both sources are on hosts the site already contacts (fapi.binance.com, data.binance.vision), so the CSP is unchanged. Privacy policy (2.1), storage and data-source texts updated ([[LG-38 The liquidity heatmap - legal check|LG-38]]).

**Alternatives rejected:**
- *Binance WebSocket depth stream* (every 100 ms): finer, but a new host (`wss://fstream.binance.com`) for the CSP and privacy policy, and a permanently open connection per chart. Polling every 10 s is enough for minute averages.
- *Paid order-book history* (e.g. Tardis, Databento for CME): not free, not allowed for a public non-commercial site.
- *A "volume heatmap" from trades only:* the footprint already shows traded volume per price.

**Why:** owner request; the order book is the half of order flow the app did not show yet.
