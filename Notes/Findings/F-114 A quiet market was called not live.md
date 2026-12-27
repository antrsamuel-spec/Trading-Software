---
id: F-114
found: 2026-12-25
area: ui
tags: [finding]
---

# F-114: A quiet market was called not live

Index: [[Findings]] · Phase: [[Phase 59 - Every Market]] · Extends: [[D-099 Live candles and the live screen|D-099]]

> **In plain words:** the app said "Connecting..." or "Not live" when simply nobody was trading. With coins that never happened. With shares at night or on a holiday it happens all the time.

**What:** the badge on the chart, the footprint, the price board and the order book judged by the last message. A market in which nothing changes sends no message.

**Measured** on 25 December 2026, 25 seconds, Coca-Cola: 0 trades, 0 changes of bid or ask, 0 figures of the last 24 hours, 3 changes of the order book, 1 candle, **23 mark prices**. Bitcoin at the same time: 467 trades and 17,122 changes of bid or ask. All 828 contracts in dollars send the mark price every second (14 or 15 times in 16 seconds).

**Fixed:** every connection also carries something that arrives every second whether anybody trades or not: the mark price, and on the connection of the order book the top of Bitcoin's book. "Live" now means "the connection works". If the ticking stops for ten seconds, the badge says so. Bid, ask and last price of a quiet market are asked for once instead of waiting for a change. The order book of two connections counts as current only if both are heard.

**Evidence:** `frontend/src/quiet.test.ts` (6 tests) and three checks in `scripts/ui_check.mjs` with the real exchange.
