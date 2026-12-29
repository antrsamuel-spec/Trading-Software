---
id: D-187
date: 2026-12-29
status: active
tags: [decision, risk]
---

# D-187: The position size calculator is a view of the RISK screen

Index: [[DECISIONS]]

> **In plain words:** type how much you are prepared to lose, your entry and your stop, and the app says how large the position may be.

## Decided
- `BTC RISK SIZE` in the Terminal. Size = money at risk / (distance to the stop + fees, slippage and funding per unit).
- It can be filled from a long or short drawn on the chart.
- The liquidation price is an estimate from a maintenance margin rate the user types. The exchange's tiers need an account key to read, so they are not fetched.
- Cross margin assumes no other positions.
