---
tags: [academy, lesson]
lesson: orders
path: required
minutes: 7
source: frontend/src/academy/lessons/p4-01-orders.lesson
---

# 4.1 Orders and how the backtester fills them

> **In plain words:** Market, limit and stop orders, and the cautious rules the backtester uses so that pretend fills are never better than real ones.

Up: [[Academy Index]] · Previous: [[AC 3.17 Putting it together - one move, read from start to finish|Putting it together: one move, read from start to finish]] · Next: [[AC 4.2 Trading costs|Trading costs]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.1 · about the Backtest window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.2 What happens inside the order book|What happens inside the order book]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. Three kinds of order
2. Real fills are worse than chart prices
3. The backtester's fill rules
4. Orders in this app's strategies
5. Check yourself (3 questions)

## Step 1: Three kinds of order

| Order | Instruction | Guarantees |
|---|---|---|
| **Market** | Trade now at the best price available | That you trade; not the price |
| **Limit** | Buy at this price or lower (sell at this price or higher) | The price; not that you trade |
| **Stop** | Once the price reaches this level, trade at market | That it triggers; not the exact price |

- A **market order** is the aggressor (lesson [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]]): it crosses the spread and pays for speed.
- A **limit order** waits in the order book. It may never be filled if the price does not come to it.
- A **stop order** sleeps until its level trades, then becomes a market order. The classic use is a **stop-loss**: "if the price falls to X, get me out".

## Step 2: Real fills are worse than chart prices

In real trading you rarely get exactly the price you see on a chart:

- A market order pays the spread and, in fast markets, can fill several ticks away: **slippage**.
- A stop triggers at its level but then fills at whatever the market offers, often worse.
- A limit order at a price that was only touched may not have filled, because other orders were ahead of yours in the queue.

A backtest that ignores this looks better than reality. So the app's backtester always leans towards the **worse** outcome.

## Step 3: The backtester's fill rules

1. **Market orders fill at the next bar's open**, never at the close of the bar where the decision was made (lesson [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).
2. **Slippage**: market orders and triggered stops fill **one tick worse** than the price seen (configurable in the Fees and slippage step).
3. **Limit orders must be beaten, not just touched.** A buy limit at 99 fills only if the price traded **below** 99. If the low was exactly 99, the app assumes you were not filled.
4. **Stop and target in the same bar**: if one bar reached both, the app cannot know which came first, so it assumes the **stop** was hit.
5. **Real prices only**: a stop computed at 7,779.2857 is rounded to a real tick, choosing the neighbour that is worse for you.
6. **Gaps**: if the market opens beyond your stop, the stop fills at the open, not at its level.
7. **At the end of the data**, any open position is closed at the last price, so every trade appears in the list.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> The Fees and slippage step. The standard values are filled in and marked (standard); change them to match your broker. Slippage is in ticks.

> [!info] Why "beaten, not touched" matters so much
> Limit orders join a queue at their price. If the price only touches your level, the orders in front of yours may absorb all the trading there, and the price leaves without filling you. Strategies that buy at exact lows or sell at exact highs look wonderful if touches count as fills, because those are, by construction, the best prices of the move.
>
> Requiring the price to trade through the level removes this optimism. It is slightly pessimistic (sometimes you would have been filled on a touch), which is the safer direction to be wrong in.
>
> The full rules, with examples, are in the project's Fill Rules reference note.

## Step 4: Orders in this app's strategies

- Example strategies and builder strategies decide at a bar's close and enter with a **market order at the next open**.
- **Stops and targets** from the risk step (lesson [[AC 4.3 Stops, targets and R|Stops, targets and R]]) are placed as soon as the entry fills and checked on every later bar, with the rules above.
- A **trailing stop** in the builder follows the price at a set distance and only ever tightens.
- The **time exit** closes a trade after N bars at the next open.

## Check yourself

**1. You place a buy limit at 99.00. The bar's low is exactly 99.00. Does the backtester fill you?**

- A. Yes, the price reached your level
- B. No, the price must trade below 99.00 to count as a fill
- C. Only if volume was high

> [!success]- Answer
> **B. No, the price must trade below 99.00 to count as a fill** Touching is not enough: orders ahead of yours may have taken all the trading at that price. The app requires the price to trade through.

**2. A bar touches both your stop and your target. What does the backtester assume?**

- A. The stop was hit first
- B. The target was hit first
- C. Whichever is closer to the open

> [!success]- Answer
> **A. The stop was hit first** A bar does not record the order of its high and low, so the cautious assumption is the loss.

**3. The market opens below your stop. Where does the stop fill?**

- A. At the stop level
- B. At the open, which is worse than the stop
- C. It does not fill

> [!success]- Answer
> **B. At the open, which is worse than the stop** A stop becomes a market order once triggered. If the price gaps past it, the fill is at the first available price, the open.

---

Up: [[Academy Index]] · Previous: [[AC 3.17 Putting it together - one move, read from start to finish|Putting it together: one move, read from start to finish]] · Next: [[AC 4.2 Trading costs|Trading costs]]
