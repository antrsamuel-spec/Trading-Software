---
tags: [academy, lesson]
lesson: ticks
path: required
minutes: 6
source: frontend/src/academy/lessons/p1-2-ticks.lesson
---

# 1.2 Ticks, points and what a move is worth

> **In plain words:** Prices move in fixed steps called ticks. Knowing what one tick and one point are worth turns chart moves into dollars.

Up: [[Academy Index]] · Previous: [[AC 1.1 What you are trading|What you are trading]] · Next: [[AC 1.3 Reading a candlestick|Reading a candlestick]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.2 · about the Chart and Backtest tabs |
| Demonstrations | 2 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Prices move in steps
2. The numbers for every market here
3. Why the tick matters for testing
4. Comparing markets fairly
5. Check yourself (3 questions)

## Step 1: Prices move in steps

A price cannot change by any amount it likes. Each market has a smallest step, called a **tick**. On ES the tick is **0.25 points**, so the price can go from 6,000.00 to 6,000.25, but never to 6,000.10.

A **point** is a move of 1.00 in the price. On ES one point is four ticks.

![[fig-ticks.svg]]
*Figure: One ES contract gains or loses $12.50 per tick and $50 per point.*

Every move on the chart can be read in three ways:

1. In **points**: "ES rose 8 points".
2. In **ticks**: "it rose 32 ticks".
3. In **dollars per contract**: "one contract made $400".

The third is what reaches your account, so it is the one to keep in mind.

## Step 2: The numbers for every market here

| Market | Tick size | One tick is worth | One point is worth |
|---|---|---|---|
| ES | 0.25 | $12.50 | $50 |
| NQ | 0.25 | $5.00 | $20 |
| YM | 1 | $5.00 | $5 |
| RTY | 0.10 | $5.00 | $50 |
| BTC | 0.10 | $0.10 per coin | $1 per coin |
| ETH | 0.01 | $0.01 per coin | $1 per coin |

For crypto the value depends on how much you hold: with 0.5 BTC, a $100 move in Bitcoin is worth $50.

> [!info] How the values are derived
> For futures, the exchange sets a **multiplier**: the dollar value of one point. ES's multiplier is $50, so one tick (a quarter point) is $50 ÷ 4 = $12.50. The app stores the tick value and derives the point value from it: point value = tick value ÷ tick size. These figures live in `config/contracts.toml` and are never typed into the code a second time, so a backtest and the chart always agree.
>
> A common beginner mistake (also made in this project's first brief) is to treat $12.50 as the value of a **point**. That would make every result four times too small. The project notes this as finding F-003.
>
> For crypto there is no multiplier: one coin moves one dollar per one-dollar move, so the point value is $1 per coin and the quantity does the scaling.

> [!example] On the chart: Ticks and points
> **In the app:** this step's *Show on the chart* button opens **ES** on **5-minute candles** and marks lines one tick and one point above the latest close, with what each step is worth in dollars per contract, and the latest bar's range in ticks. A card beside the chart reads out the actual numbers.
>
> The two dashed lines sit one tick and one point above the latest close. The card works out the latest candle's range in points, ticks and dollars.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 5m.

## Step 3: Why the tick matters for testing

The tick is the smallest amount anything can cost or earn, so it appears everywhere in an honest backtest:

- **Slippage** is counted in ticks: this app assumes every market order and every stop fills one tick worse than the price seen (lesson [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]).
- **Stops and targets** must sit on real prices. A stop calculated at 6,001.13 does not exist; the app rounds it to a real tick, choosing the worse of the two neighbours.
- **Costs in ticks**: a round trip on ES costs about 2.6 ticks with the app's standard fees (lesson [[AC 4.2 Trading costs|Trading costs]]). A strategy that hopes to make 3 ticks per trade keeps almost nothing.

> [!warning] Careful
> Small timeframes have small moves. If the average 1-minute bar on ES spans 4 ticks, a strategy needs a large share of each bar just to cover costs. This is one reason short-timeframe strategies are hard.

## Step 4: Comparing markets fairly

Points are not comparable between markets: 10 points on ES (about 0.17% at 6,000) is a very different move from 10 points on YM (about 0.02% at 44,000). To compare, use one of:

- **Percent**: the move divided by the price.
- **Dollars per contract**: what one contract would have made.
- **ATR multiples**: the move divided by the market's typical bar size (lesson [[AC E2.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]).

The backtester reports profit in dollars and drawdown in dollars and percent, so results from different markets can be put side by side in a portfolio.

> [!example] On the chart: Ticks and points
> **In the app:** this step's *Show on the chart* button opens **BTC** on **15-minute candles** and marks lines one tick and one point above the latest close, with what each step is worth in dollars per contract, and the latest bar's range in ticks. A card beside the chart reads out the actual numbers.
>
> The same ruler on Bitcoin: a tick is only ten cents per coin, so ranges look huge in ticks. That is why crypto is easier to compare in percent or in dollars.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 15m.

## Check yourself

**1. ES moves from 6,010.50 to 6,012.00. How many ticks is that, and what is it worth for one contract?**

- A. 1.5 ticks, $75
- B. 6 ticks, $75
- C. 6 ticks, $300
- D. 1.5 ticks, $18.75

> [!success]- Answer
> **B. 6 ticks, $75** The move is 1.5 points. Each point has four 0.25 ticks, so 6 ticks; 6 × $12.50 = $75 (or 1.5 × $50).

**2. What is one point worth on NQ?**

- A. $5
- B. $20
- C. $50

> [!success]- Answer
> **B. $20** NQ's tick is 0.25 points and worth $5, so one point (four ticks) is $20.

**3. Why does the app round a stop price to a real tick?**

- A. To make the result look better
- B. Because prices can only trade on ticks, and it picks the worse neighbour to stay cautious
- C. Because the chart cannot draw other prices

> [!success]- Answer
> **B. Because prices can only trade on ticks, and it picks the worse neighbour to stay cautious** A price like 6,001.13 never trades on ES. Rounding to a real tick, and choosing the side that is worse for you, keeps the backtest realistic.

---

Up: [[Academy Index]] · Previous: [[AC 1.1 What you are trading|What you are trading]] · Next: [[AC 1.3 Reading a candlestick|Reading a candlestick]]
