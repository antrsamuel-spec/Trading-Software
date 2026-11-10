---
tags: [plain-english]
---

# What a backtest is

Up: [[Plain English Index]] · Previous: [[PE-05 Trading hours and holidays]] · Next: [[PE-07 No peeking into the future]]

## The idea

A **strategy** is a set of rules, such as "buy when the price breaks above its recent high". A **backtest** replays past prices one bar at a time and pretends to follow those rules, recording every pretend trade and how much it would have made or lost.

## How the replay works

For every bar, in order:

1. Any orders decided at the previous bar are tried against this bar's prices.
2. The pretend account's value is updated at this bar's closing price.
3. The strategy is shown the prices **up to and including this bar** and decides what to do next.

That loop is the **engine**. Strategies plug into it.

## The two example strategies

They exist to test the engine, not to make money.

- **Moving-average crossover:** compares the average of the last 10 closing prices with the last 30. Short-term average rises above long-term: buy. Falls below: sell. It is always in a position.
- **Breakout with ATR stop:** buys when the price closes above the highest price of the last 20 bars, sells short when it closes below the lowest. Each trade gets a safety exit (a "stop") placed a distance based on how much prices have recently been moving. That measure is called ATR, the Average True Range.

## A backtest is not a promise

Past prices never repeat exactly. A good backtest result can still be luck, especially after trying many settings ([[PE-10 Why optimizing can fool you]]).
