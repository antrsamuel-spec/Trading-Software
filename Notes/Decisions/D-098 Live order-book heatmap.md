---
id: D-098
date: 2026-11-30
status: active
tags: [decision, chart, orderflow, data]
---

# D-098: Live order-book heatmap

Index: [[DECISIONS]] · Decided 2026-11-30 · Plain English: [[PE-30 The live order-book heatmap]] · Phase: [[Phase 15 - Live Order-Book Heatmap]] · Builds on: [[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]]

> **In plain words:** a new chart type shows the order book as it changes, in its own picture: time to the right, price upwards, colour for how many orders wait there, with trades as circles. It records while you watch.

**Owner request (2026-11-30):** "i mean heatmap like bookmaps heatmap" (after D-096's heatmap behind the candles).

**Decision:**
- **A chart type of its own**, "Live heatmap (order book)", next to Candles and Footprint, in every chart of the layout (D-097). Its own canvas (`chart/liveHeatmap.ts`), not lightweight-charts: the library needs bars and cannot draw a pixel image per half second.
- **Data:** a local copy of Binance's futures order book (`live/orderBook.ts`): REST snapshot of 1,000 levels a side plus the depth stream every 100 ms, with Binance's sync rules (`U`/`u`/`pu`; a gap reloads the snapshot). Trades from the aggregated-trade stream. Two WebSockets to `fstream.binance.com` ([[F-070 Binance futures streams moved to separate paths|F-070]]).
- **Recording** (`live/heatStore.ts`): one column per **0.5 s** with the resting quantity per price row (rows about 0.002 % of the price on a 1-2-2.5-5 scale: BTC 2 dollars), ±400 rows around the price, best bid and ask, buy and sell volume. After 15 minutes columns merge into 5-second averages; after 4 hours they are dropped (at most about 15 MB per market). **Memory only:** nothing is written to the browser's storage, so no storage key and no consent question.
- **Shared per market** (`live/feed.ts`): two charts of the same market use one connection and one recording. The connection closes 2 minutes after the last chart showing it closes or the Chart tab is left; the recording stays for the visit.
- **Drawing:** colour ramp from the chart background through blue, cyan, yellow, orange and red to white (light themes: to deep red), defined in `theme.ts` (`heatRamp`), scaled so that the brightest 1 % of what is on screen saturate, divided by a **Contrast** slider. Best bid/ask lines, trades as circles (area ∝ volume, buyer/seller share as a pie), "Book now" bars on the right, price and time axes, crosshair and readout. Wheel zooms time, Shift + wheel or the price axis zooms price, drag pans, double-click or "Follow live" returns to the newest data. **Rows** groups 1-25 base rows. Settings are remembered with the chart (`chart.workspace.v1`, key unchanged).
- **Honesty:** levels beyond the snapshot's 1,000 levels are only known once they change; they are drawn fainter and the readout says so. A new snapshot is fetched when the price nears the edge of the last one (at most once a minute). The status line warns when Binance has sent nothing for 10 s. No history before the chart was opened (F-069).
- **Legal:** new host `wss://fstream.binance.com` in the CSP (`legal.py`, `frontend/vercel.json`) and the privacy policy (version 2.2), data-sources text updated ([[LG-39 The live order-book heatmap - legal check|LG-39]]). Only opened after the first-visit notice (the Chart tab needs the market list, which loads after it).
- **Not in backtests**, like D-096.

**Alternatives rejected:**
- *Finer columns (100 ms, every depth event):* 5x the memory for little visible gain at normal zoom; 0.5 s keeps 15 minutes sharp.
- *Partial-depth stream (20 levels):* simpler, but too narrow to show walls away from the price.
- *Saving the recording in IndexedDB:* would make it survive reloads, but adds a storage entry for tens of MB per hour; can be added later if wanted.
- *Named after a commercial product:* the app's labels describe what it is (F-062).
