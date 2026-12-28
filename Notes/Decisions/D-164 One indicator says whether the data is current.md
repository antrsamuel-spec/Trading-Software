---
id: D-164
date: 2026-12-28
status: active
tags: [decision, ui, live]
---

# D-164: One indicator says whether the data is current

Index: [[DECISIONS]] · OBRIUM item 2

> **In plain words:** a small sign at the top says whether the numbers are fresh. If the internet drops, it turns red within seconds and the numbers turn grey.

- `live/health.ts`: every live connection says when it is expected, when it is heard from, when it misses messages and when it is closed on purpose.
- The top bar shows **Live, Connecting, Stopped, Offline or No live data**, with the seconds of silence. Clicking lists each feed, its gaps and how far the computer's clock is from Binance's.
- Limits: prices, candles and order book 10 s; trades and options 15 s; headlines 3 min.
- No network: the figures turn grey. When it returns, every feed starts again and fills in what it missed.
- A sound when a feed stops is **off** until ticked.
- **Fixed with it:** the trade list called itself "not live" above listed trades, because it asked the order book's connection.

## Not covered

- Downloads that are not live connections (economic figures, funding history, figures fetched every few minutes) are not in the list.
- One stopped feed does not grey only its own numbers; the screen's "Not live" line and the indicator say it.
- The start page has no top bar, so no indicator.
