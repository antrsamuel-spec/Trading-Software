---
tags: [academy, lesson]
lesson: levels
path: required
minutes: 6
source: frontend/src/academy/lessons/p5-02-levels.lesson
---

# 5.2 Support, resistance and prior-day levels

> **In plain words:** Prices that many traders watch can matter just because they are watched. Learn the common reference levels and how to test them.

Up: [[Academy Index]] · Previous: [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]] · Next: [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.2 · about the Chart window and Builder window tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.
> - **VWAP**: Today's average price, counting big trades more.

## What you will learn

1. Support and resistance
2. The most-watched reference prices
3. Levels in the builder
4. Check yourself (3 questions)

## Step 1: Support and resistance

- **Support**: a price area where falls have stopped before, as if buyers were waiting there.
- **Resistance**: a price area where rises have stopped before, as if sellers were waiting.

When resistance is broken, traders often expect it to act as support on a return, and the other way round.

Why might this work at all? Because many traders watch the same obvious prices and place orders around them: stops just beyond them, limit orders at them. Levels matter, when they do, mostly **because they are watched**.

## Step 2: The most-watched reference prices

| Level | What it is |
|---|---|
| Prior-day high and low | The extremes of the previous trading day |
| Prior-day close | Where yesterday ended; today's open is compared with it ("the gap") |
| Today's open | The first price of the trading day |
| Opening range | The high and low of the first minutes of the session (lesson [[AC 6.5 Three recipes, step by step\|Three recipes, step by step]]) |
| VWAP | Today's average traded price (lesson [[AC 5.7 VWAP, the average price paid\|VWAP, the average price paid]]) |
| Round numbers | 100,000 on BTC, 3,000 on ETH |
| Pivot points | A formula from the previous day's high, low and close |

> [!example] On the chart: Prior-day levels
> **In the app:** this step's *Show on the chart* button opens **BTC** on **15-minute candles** and marks the previous trading day's high, low and close as lines, and today's open. A card beside the chart reads out the actual numbers.
>
> The previous trading day is shaded, with its high, low and close drawn across today, and today's open. The card says where the price is now relative to them.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 15m.

## Step 3: Levels in the builder

The **Levels** group makes these testable:

- **Previous day high / low / close**;
- **Today so far: open / high / low**;
- **Classic pivot points (from previous day)**: pivot, R1, S1, R2, S2;
- **Opening range high / low (first N bars of the day)**;
- **Donchian Channels** for the highest high and lowest low of the last N bars.

For example, "Close crosses above Previous day high" turns a breakout of yesterday's high into a rule; "Low is below Previous day low AND Close is above Previous day low" describes a failed breakdown that reclaimed the level.

> [!info] A level is a zone, not a line
> Prices rarely turn at exactly the same tick twice. Treat levels as zones a few ticks or a fraction of ATR wide. In rules, use the multiplier (× 1.001) or compare with a band rather than requiring an exact touch.
>
> Be careful with hindsight: on a finished chart it is easy to draw lines where the price turned. The test is whether a level defined **in advance** (like yesterday's high) changes what happens next, on many days, after costs.

## Check yourself

**1. Why might a widely watched level matter at all?**

- A. Many traders place orders around it, so their behaviour can make it matter
- B. Prices are mathematically attracted to round numbers
- C. The exchange enforces it

> [!success]- Answer
> **A. Many traders place orders around it, so their behaviour can make it matter** Levels work, when they do, because of the orders and decisions of the traders watching them.

**2. Today's open is far above yesterday's close. What is that called?**

- A. A squeeze
- B. A gap
- C. A divergence

> [!success]- Answer
> **B. A gap** The difference between the prior close and the new open is the gap.

**3. Which builder rule describes a failed breakdown below yesterday's low?**

- A. Close crosses below Previous day low
- B. Low is below Previous day low AND Close is above Previous day low
- C. High is above Previous day high

> [!success]- Answer
> **B. Low is below Previous day low AND Close is above Previous day low** The price traded below the level during the bar but closed back above it: the breakdown failed.

---

Up: [[Academy Index]] · Previous: [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]] · Next: [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]
