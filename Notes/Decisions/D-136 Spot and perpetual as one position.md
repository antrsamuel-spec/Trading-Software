---
id: D-136
date: 2026-12-20
status: active
tags: [decision]
---

# D-136: Spot and perpetual as one position

Index: [[DECISIONS]] · Plain English: [[PE-67 Being paid to hold, and how it can fail]] · Phase: [[Phase 50 - Spot and Perpetual Backtest]] · Previous: [[D-135 Ranking backtest over the largest coins|D-135]]

> **In plain words:** you can now test the trade that buys a coin, bets against its contract, and lives from the payments in between.

**Reason:** the owner asked for the four tools proposed in [[Phase 47 - Documented Edges]].

| Choice | Why |
|---|---|
| Funding is booked as money on the moment it was paid, on the contract's mark price | That is how the exchange does it |
| The margin of the short is followed every hour with the hour's highest mark price | The danger of this trade is not the price but the margin of one leg |
| The short can be refilled from the cash, or closed by force | Both happen in reality; the result lists each event |
| Spot prices from Binance's public files, each checked with its checksum | The live spot interface would have been another host to contact |
| Open all the time, or only while funding is above a level | The second is the usual way to run it |
| Profit is split into funding, price of both legs, costs and liquidations | So it is visible what earned the money |
