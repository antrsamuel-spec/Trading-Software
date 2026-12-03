---
tags: [academy, lesson]
lesson: momentum
path: required
minutes: 7
source: frontend/src/academy/lessons/p5-06-momentum.lesson
---

# 5.6 RSI, MACD and momentum

> **In plain words:** Momentum indicators measure how strongly the price has been moving. Learn RSI, MACD and stochastics, and what overbought really means.

Up: [[Academy Index]] · Previous: [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]] · Next: [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.6 · about the Chart, Builder and Research tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **In-sample**: The older data used to choose or build something.

## What you will learn

1. What momentum measures
2. RSI
3. MACD
4. Testing a momentum idea quickly
5. Check yourself (3 questions)

## Step 1: What momentum measures

**Momentum** indicators measure the speed and strength of recent moves rather than the price level. They answer questions like "have the last 14 bars been mostly up?" or "is the recent move accelerating or slowing down?".

Two broad ways to use them, which point in opposite directions:

- **Trend following**: strong momentum tends to continue, so buy strength.
- **Mean reversion**: extreme moves tend to snap back, so buy weakness.

Which one works (if either) depends on the market, the timeframe and the period. That is a question for testing, not for belief.

## Step 2: RSI

The **relative strength index** compares the size of recent gains with recent losses, on a scale from 0 to 100:

- Above 50: gains have outweighed losses over the period.
- Above **70** is traditionally called **overbought**; below **30**, **oversold**.

The standard period is 14 bars. Short periods (2 to 5) make RSI swing to extremes often, which is used by short-term mean-reversion ideas such as the builder's example RSI pullback (RSI(2) below 10).

> [!example] On the chart: RSI extremes
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks the start of every stretch where the 14-bar RSI fell below 30 or rose above 70, and the current RSI. A card beside the chart reads out the actual numbers.
>
> The start of every stretch with RSI(14) below 30 (green) or above 70 (red), and the current value.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

> [!warning] Careful
> "Overbought" does not mean "about to fall". In a strong uptrend RSI can stay above 70 for a long time while the price keeps rising. The labels describe the past, not the future.

## Step 3: MACD

The **MACD** (moving average convergence divergence) is the difference between a fast and a slow EMA (by default 12 and 26 bars):

- **MACD line** = EMA(12) − EMA(26). Positive when the short-term average is above the long-term one.
- **Signal line** = a 9-bar EMA of the MACD line.
- **Histogram** = MACD line − signal line: shows whether momentum is increasing or fading.

A common rule is "MACD line crosses above the signal line". It is essentially a smoothed moving-average crossover (lesson [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]]), with the same strengths and the same whipsaws.

> [!info] Other momentum indicators in the builder
> | Indicator | In one line |
> |---|---|
> | Stochastic oscillator | Where the close sits within the last N bars' range, 0 to 100 |
> | Stochastic RSI | The stochastic applied to RSI: very sensitive |
> | ROC (rate of change %) | Percent change over N bars |
> | Momentum (points) | Change in points over N bars |
> | CCI | Distance of the typical price from its average, in units of its average deviation |
> | Williams %R | Like the stochastic, on a 0 to −100 scale |
> | TSI, PPO, TRIX, Awesome oscillator | Different smoothings of the same momentum idea |
> | Connors RSI | A short-term mean-reversion score combining RSI, streaks and percentile rank |
>
> Most of them are strongly related to each other. Testing ten momentum indicators is not ten independent ideas, and it still counts as ten trials.

## Step 4: Testing a momentum idea quickly

Before building a strategy, ask the signal lab (lesson [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]): pick RSI (14) on BTC 1h over a year, and it shows what happened after low, middle and high RSI values, in-sample and out-of-sample, compared with costs. If high RSI was followed by higher returns, momentum continued; if by lower returns, it reverted.

## Check yourself

**1. RSI(14) is 78. What does that tell you for certain?**

- A. The price will fall soon
- B. Recent gains have clearly outweighed recent losses over the last 14 bars
- C. The market is closed

> [!success]- Answer
> **B. Recent gains have clearly outweighed recent losses over the last 14 bars** RSI describes recent moves. "Overbought" is a label, not a forecast.

**2. What is the MACD line?**

- A. The difference between a fast and a slow exponential moving average
- B. The average of RSI
- C. The volume-weighted price

> [!success]- Answer
> **A. The difference between a fast and a slow exponential moving average** By default MACD = EMA(12) − EMA(26). The signal line is a 9-bar EMA of it.

**3. You test RSI, Stochastic and Williams %R as separate signals. Why should you be careful?**

- A. They use different data
- B. They measure nearly the same thing, but each test still counts as a trial
- C. They cannot be tested in the signal lab

> [!success]- Answer
> **B. They measure nearly the same thing, but each test still counts as a trial** Closely related indicators give correlated results. Trying them all raises the chance that one looks good by luck.

---

Up: [[Academy Index]] · Previous: [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]] · Next: [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]]
