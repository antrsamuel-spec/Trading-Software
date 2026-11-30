---
id: F-070
date: 2026-11-30
tags: [finding, data, binance]
---

# F-070: Binance's futures streams moved to separate paths

Index: [[Findings]] · Found 2026-11-30 · Used by: [[D-098 Live order-book heatmap|D-098]]

> **In plain words:** Binance's live feed now hands out order-book updates and trades at two different addresses; the old address still sends the order book but no longer sends the trade summary.

Measured from this computer with a WebSocket client, 5 seconds per test (BTCUSDT, USD-M futures):

| Address | Result |
|---|---|
| `wss://fstream.binance.com/stream?streams=btcusdt@depth@100ms` | 32 depth updates (works) |
| `wss://fstream.binance.com/public/stream?streams=btcusdt@depth@100ms` | 32 depth updates (works) |
| `wss://fstream.binance.com/ws/btcusdt@aggTrade` (old path) | **0 messages** |
| `wss://fstream.binance.com/market/stream?streams=btcusdt@aggTrade` | 10 aggregated trades; with ETH added, 655 in 5 s |

Depth events carry `U`, `u` and `pu` (first, last and previous update id), so a local book can be checked for gaps; aggregated trades carry `p`, `q`, `T` and `m` (true = the buyer was the maker, i.e. a sell). The REST snapshot (`/fapi/v1/depth?limit=1000`, weight 20) still comes from `fapi.binance.com`.

**Consequence:** the live heatmap uses `/public` for depth and `/market` for trades. If Binance moves them again, the status line shows the connection error and the check `scripts/ui_check.mjs` fails.
