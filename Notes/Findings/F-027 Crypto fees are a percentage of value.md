---
id: F-027
found: 2026-11-10
area: backtest
tags: [finding]
---

# F-027: Crypto fees are a percentage of value

Index: [[Findings]]

> **In plain words:** On crypto exchanges the fee grows with the trade's size, so it's charged as a percentage.

**What:** Binance charges a percentage of each trade's value (standard taker rate 0.05% per side), not a fixed fee per contract.

**Why it matters:** At about $73,000 per BTC, that is about $36 per coin per side; any flat per-contract figure would be meaningless.

**Evidence:** Binance fee model; 0.05% is a placeholder until your account tier is known.

**Related:** [[D-042 Percentage commission for crypto]]
