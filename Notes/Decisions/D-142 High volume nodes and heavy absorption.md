---
id: D-142
date: 2026-12-21
status: active
tags: [decision, chart, orderflow]
---

# D-142: High volume nodes and heavy absorption

Index: [[DECISIONS]] · Plain English: [[PE-73 Where the most was traded]] · Phase: [[Phase 56 - Volume Nodes and Absorption]] · Previous: [[D-141 A name on the start page|D-141]] · Builds on: [[D-139 Footprint numbers from further out|D-139]]

> **In plain words:** two new chart indicators show where most of the trading happened and where heavy selling or buying was soaked up.

**Reason:** owner request.

| Choice | Why |
|---|---|
| HVN works on candle and footprint charts | The owner wants to select it like any indicator |
| On candles, a candle's volume is spread evenly from low to high; candles with a footprint use their real rows | A candle does not say at which price its volume traded. The menu and the lesson call it an estimate |
| About 120 price rows; a node is a peak of at least 1.25 times the average row, and reaches while rows hold 75 % of the peak | Evenly spread volume then gives no node instead of a made-up one |
| The areas are drawn over the candles they count | They describe those candles together and were not known earlier; the lesson says so |
| Absorption only on footprint charts, switched off with a reason elsewhere | It needs the aggressive side of every trade; candles do not have it |
| A mark needs all of: edge volume of at least 2.5 times the average of the 20 candles before, 1.5 times more of one side, a close on the other half of the range | "Heavy", "one-sided" and "did not give way", each as a number that can be checked |
| Only finished candles are marked, with earlier candles as the comparison | A mark never disappears again |
| Absorbed selling is green, absorbed buying red | The colour names who was waiting there |
| Both are in the Builder and the signal lab too (`hvn`, `of_absorption`) | The owner asked for it. Rules use values: the nearest node above or below the close; how many times the usual volume was absorbed |
| The Builder works out the nodes again at every bar from the bars up to then | Causal, so a strategy never sees a later node. It uses the estimate from candles, also in order-flow tests |
| Four new order-flow columns: `edge_sell`, `edge_buy`, `held_sell`, `held_buy`, mirrored in the look-ahead check | A backtest keeps one row per bar, not the price rows |
| Chart (TypeScript) and engine (Python) are tested against one reference file, `volumeNodesGolden.json` | Two versions of a rule drift apart unless something holds them together |
