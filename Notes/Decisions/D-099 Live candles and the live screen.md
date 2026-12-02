---
id: D-099
date: 2026-12-02
status: active
tags: [decision, chart, orderflow, data]
---

# D-099: Live candles and the live screen

Index: [[DECISIONS]] · Decided 2026-12-02 · Plain English: [[PE-31 Live charts]] · Phase: [[Phase 16 - Live Charts and Calendar]] · Builds on: [[D-098 Live order-book heatmap|D-098]]

> **In plain words:** the newest candle moves with every trade, and a new screen shows very short candles, the waiting orders and every trade.

**Owner request (2026-12-02):** "add live charts at tradovate live type of level, if possible".

**Decision:**
- **Live candles** (`live/candleFeed.ts`): one WebSocket per market and timeframe with Binance's own candle (`kline`) and every aggregated trade. The candle message decides; newer trades move the close in between. All eight timeframes, on by default, switch above the chart.
- **No gaps:** 200 candles are downloaded at the start and after every lost connection. The chart only continues if every candle in between is there and the times line up.
- **Honest status:** LIVE with time to close; NOT LIVE after 10 s without a message.
- **Display only.** Backtests keep using finished bars (D-021). Academy demonstrations switch live off.
- **Drawing:** only the newest points change (candles up to 10 times a second, indicators once a second), so panning and hovering stay undisturbed.
- **Live screen**, a chart type: candles of 1-30 s or 50/200/1,000 trades, buy-minus-sell bars, order ladder, trade list. It shares the connection of the live heatmap. Starts with the last 1,000 trades; trade gaps are filled by id. Memory only.

**Rejected:** sending orders (a different, regulated kind of product); live CME futures (paid licence); saving trades (tens of MB per hour).
