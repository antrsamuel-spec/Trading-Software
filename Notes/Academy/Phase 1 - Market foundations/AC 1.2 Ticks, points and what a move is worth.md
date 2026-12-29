---
tags: [academy, lesson]
lesson: ticks
path: required
minutes: 6
source: frontend/src/academy/lessons/p1-2-ticks.lesson
---

# 1.2 Ticks, points and what a move is worth

> **In plain words:** Prices move in fixed steps called ticks. Knowing the tick and the position size turns chart moves into dollars.

Up: [[Academy Index]] · Previous: [[AC 1.1 What you are trading|What you are trading]] · Next: [[AC 1.3 Reading a candlestick|Reading a candlestick]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.2 · about the Chart window and Backtest window tabs |
| Demonstrations | 2 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Prices move in steps
2. What a move is worth on a perpetual
3. Why the tick matters for testing
4. Comparing markets fairly
5. Check yourself (3 questions)

## Step 1: Prices move in steps

A price cannot change by any amount it likes. Each market has a smallest step, called a **tick**. On Bitcoin's perpetual the tick is **$0.10**: the price can go from 60,000.00 to 60,000.10, but never to 60,000.05. On Ether's it is $0.01; on very cheap coins it can be $0.000001.

A **point** is a move of 1.00 in the price. On Bitcoin one point is ten ticks.

![[fig-ticks.svg]]
*Figure: The same idea on any market: the price moves in whole ticks, and a point is a fixed number of them.*

Every move on the chart can be read in three ways:

1. In **points** (dollars of price): "Bitcoin rose 400".
2. In **percent**: "it rose 0.67%".
3. In **dollars for your position**: "0.5 BTC made $200".

The third is what reaches your account, so it is the one to keep in mind.

## Step 2: What a move is worth on a perpetual

On a USDT perpetual, **one coin gains or loses $1 for every $1 the price moves**. The position size does the scaling:

| Market (examples) | Tick | One tick for 1 coin | Smallest quantity |
|---|---|---|---|
| BTC | $0.10 | $0.10 | 0.001 BTC |
| ETH | $0.01 | $0.01 | 0.001 ETH |
| A coin priced around $1 | $0.0001 | $0.0001 | often 1 coin |

The app reads every market's tick and quantity step from Binance's market list, so the backtester always uses the real values.

> [!info] Classic futures work differently
> On CME futures each contract has a fixed **multiplier**. One ES (S&P 500) contract is worth $50 per index point, and its tick of 0.25 points is worth $12.50. A common beginner mistake is to treat $12.50 as the value of a point, which makes every result four times too small (this project's first brief made it; finding F-003).
>
> Crypto perpetuals have no multiplier: the value per point is $1 per coin, and the quantity, which can be a fraction, sets the size.

> [!example] On the chart: Ticks and points
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks lines one tick and one point above the latest close, with what each step is worth in dollars per contract, and the latest bar's range in ticks. A card beside the chart reads out the actual numbers.
>
> The two dashed lines sit one tick and one point above the latest close. The card works out the latest candle's range in points, ticks and dollars per coin.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

## Step 3: Why the tick matters for testing

The tick is the smallest amount anything can cost or earn, so it appears everywhere in an honest backtest:

- **Slippage** is counted in ticks: this app assumes every market order and every stop fills one tick worse than the price seen (lesson [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]).
- **Stops and targets** must sit on real prices. A stop calculated at 60,001.13 does not exist; the app rounds it to a real tick, choosing the worse of the two neighbours.
- **Costs**: percentage fees are usually much larger than one tick on crypto (lesson [[AC 4.2 Trading costs|Trading costs]]).

> [!warning] Careful
> Small timeframes have small moves. If the average 1-minute Bitcoin bar spans 0.05%, while one round trip of fees costs 0.1%, a strategy needs two full average bars just to break even. This is one reason short-timeframe strategies are hard.

## Step 4: Comparing markets fairly

Points are not comparable between coins: a $10 move is tiny for Bitcoin and enormous for a $1 coin. To compare, use:

- **Percent**: the move divided by the price.
- **ATR multiples**: the move divided by the coin's typical bar size (lesson [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]).
- **Dollars for equal risk**: what positions sized to the same risk would have made (lesson [[AC 4.4 Position sizing|Position sizing]]).

> [!example] On the chart: Ticks and points
> **In the app:** this step's *Show on the chart* button opens **ETH** on **15-minute candles** and marks lines one tick and one point above the latest close, with what each step is worth in dollars per contract, and the latest bar's range in ticks. A card beside the chart reads out the actual numbers.
>
> The same ruler on Ether: a tick is one cent, so the latest bar's range spans many more ticks than you might expect.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ETH → timeframe 15m.

## Check yourself

**1. You hold 2 ETH and Ether moves from 3,000.00 to 3,012.50. What is the move worth?**

- A. $12.50
- B. $25
- C. $1,250

> [!success]- Answer
> **B. $25** Each coin gains $1 per $1 move: 12.50 × 2 = $25.

**2. What is one tick worth for 1 BTC on Binance's perpetual?**

- A. $0.10
- B. $12.50
- C. $1

> [!success]- Answer
> **A. $0.10** Bitcoin's tick is $0.10 and one coin moves $1 per $1, so one tick is ten cents per coin.

**3. Why does the app round a stop price to a real tick?**

- A. To make the result look better
- B. Because prices can only trade on ticks, and it picks the worse neighbour to stay cautious
- C. Because the chart cannot draw other prices

> [!success]- Answer
> **B. Because prices can only trade on ticks, and it picks the worse neighbour to stay cautious** A price between ticks never trades. Rounding to a real tick, on the side that is worse for you, keeps the backtest realistic.

---

Up: [[Academy Index]] · Previous: [[AC 1.1 What you are trading|What you are trading]] · Next: [[AC 1.3 Reading a candlestick|Reading a candlestick]]
