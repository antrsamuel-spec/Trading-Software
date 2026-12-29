---
id: D-182
date: 2026-12-29
status: active
tags: [decision, alerts]
---

# D-182: Alerts on cumulative delta

Index: [[DECISIONS]] · OBRIUM item 7

> **In plain words:** the bell can warn when buying has outrun selling (or the reverse) by a chosen amount since midnight.

## Decided
- Bought minus sold in coins since 00:00 UTC, from Binance's 5-minute candles (their taker-buy volume), asked every 20 seconds. Same address as the other market data.
- Older than a minute, or from yesterday, counts as unknown: no alert fires on it.
