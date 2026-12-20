---
id: D-135
date: 2026-12-20
status: active
tags: [decision]
---

# D-135: Ranking backtest over the largest coins

Index: [[DECISIONS]] · Plain English: [[PE-66 Testing a list instead of one coin]] · Phase: [[Phase 49 - Ranking Backtest]] · Previous: [[D-134 One research log counts every try|D-134]]

> **In plain words:** you can now test a rule on up to dozens of coins at once, including coins that no longer exist.

**Reason:** the owner asked for the four tools proposed in [[Phase 47 - Documented Edges]].

| Choice | Why |
|---|---|
| A switch at the top of the Backtest tab, no new tab | Nothing shown twice (D-124) |
| The list of coins comes from `config/ranking_universe.json`: for each month since 2020 the largest perpetuals, delisted ones included | Today's list would leave out the losers (survivorship bias) |
| Coins are chosen again at every rebalancing from finished days only; trades happen at the next day's opening price | No look-ahead (rule 4) |
| Funding is always part of the result | It decided the result of carry in [[F-090 Trend, momentum and carry on Binance perpetuals|F-090]] |
| Data loads in small steps and stays on the computer | The page stays usable, and the second run takes seconds |
| Runs count in the research log and can be locked | D-134 |
