---
id: D-046
date: 2026-11-10
status: active
tags: [decision]
---

# D-046: Data sources chosen per instrument

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Each market only offers the data sources that actually carry it.

**Decision:** Each instrument lists its allowed sources in `config/contracts.toml`, the first being the default. The API refuses a source an instrument doesn't have, and the menus only show valid ones.

**Why:** Yahoo has no Binance perpetuals and Binance has no CME futures; mixing them silently would load the wrong market.
