---
id: D-186
date: 2026-12-29
status: active
tags: [decision, alerts]
---

# D-186: A condition alert can watch the entry rule of your own strategy

Index: [[DECISIONS]]

> **In plain words:** you can be told when the entry rule of a strategy you built becomes true.

## Decided
- `POST /api/signals` returns the last 20 candle closes at which the rule was true, using the same data and rule arrays as a backtest.
- Positions and limits per day are not considered: it is the rule, not a simulated trade.
- A forming candle is never counted, and only candles that close after watching began can fire.
- It is the user's own rule, reported as such. No order can be sent from it.
