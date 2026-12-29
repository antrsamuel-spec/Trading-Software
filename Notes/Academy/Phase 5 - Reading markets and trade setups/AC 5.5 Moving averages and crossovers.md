---
tags: [academy, lesson]
lesson: moving-averages
path: required
minutes: 7
source: frontend/src/academy/lessons/p5-05-moving-averages.lesson
---

# 5.5 Moving averages and crossovers

> **In plain words:** Moving averages smooth the price to show its direction. Learn simple versus exponential averages, crossovers, and why they lag.

Up: [[Academy Index]] · Previous: [[AC 5.4 Context - what kind of market is this|Context: what kind of market is this?]] · Next: [[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.5 · about the Chart window and Builder window tabs |
| Demonstrations | 2 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]]

## What you will learn

1. Smoothing the noise
2. Simple versus exponential
3. Crossovers
4. Averages as filters
5. Check yourself (3 questions)

## Step 1: Smoothing the noise

A **moving average** is the average closing price of the last N bars, recalculated at every bar. It turns a jagged price line into a smooth one that shows the general direction.

- A **20-bar simple moving average (SMA)** on 1-hour bars is the average close of the last 20 hours.
- When the price is **above** a rising average, the market has been going up; **below** a falling one, down.

![[fig-ma.svg]]
*Figure: The fast average (purple) follows the price closely; the slow one (pink) shows the broader direction.*

## Step 2: Simple versus exponential

- **SMA** (simple): every one of the last N closes counts equally.
- **EMA** (exponential): recent closes count more, older ones fade gradually.

The EMA reacts faster to a new move, and is also fooled more often by moves that reverse quickly. Neither is better; they trade speed against stability.

> [!example] On the chart: Simple versus exponential average
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks a 20-bar simple and a 20-bar exponential moving average on the same candles. A card beside the chart reads out the actual numbers.
>
> A 20-bar SMA (purple) and a 20-bar EMA (pink) on the same candles. After a sharp move, see which one turns first.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

> [!info] All averages lag, by construction
> An average of the last N bars is centred around N/2 bars ago, so it always **lags** the price. A 50-bar SMA turns roughly 25 bars after the price did. The faster averages in the builder (HMA, DEMA, TEMA, ZLEMA, KAMA and others) try to reduce the lag with clever weighting, at the cost of more false turns.
>
> There is no free lunch: anything that only uses past prices (which every honest indicator must) has to choose between reacting fast and ignoring noise. The builder offers 14 moving-average types; they are all causal, meaning each value only uses bars up to its own, which the project's tests check automatically.

## Step 3: Crossovers

The most classic rule in trading: go long when a **fast** average crosses **above** a **slow** one, and short when it crosses below. The idea is that the fast average reacts to a new trend first.

> [!example] On the chart: Moving-average crossover
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks a 20-bar and a 50-bar simple moving average, with every crossover marked. A card beside the chart reads out the actual numbers.
>
> A 20-bar and a 50-bar SMA with every crossover marked. Count how many crossovers came in sideways stretches and reversed quickly.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

In a strong trend, crossovers catch a large part of the move. In a sideways market they come often and reverse quickly, each time paying costs: these false signals are called **whipsaws**. Most of the time markets are not trending, which is why simple crossover strategies often lose after costs.

The app's first example strategy, **Moving-average crossover (example)**, is exactly this rule, and is there to test the engine, not to make money.

## Step 4: Averages as filters

A common, more modest use: a long average as a **filter**. "Only take long trades when the close is above the 200-bar average" keeps a strategy out of downtrends. In the builder that is one rule in the **When to trade** stage (lesson [[AC 6.3 Building a strategy without code|Building a strategy without code]]).

Other useful builder indicators in this family:

| Indicator | Use |
|---|---|
| Moving-average slope (% per bar) | Is the average rising or falling, and how steeply? |
| Moving-average envelope | Bands a fixed percentage above and below an average |
| VWMA | An average weighted by volume |

## Check yourself

**1. Why does a 50-bar SMA lag the price?**

- A. It averages the last 50 bars, so it reflects prices from about 25 bars ago on average
- B. Because it uses future data
- C. Because it only updates once a day

> [!success]- Answer
> **A. It averages the last 50 bars, so it reflects prices from about 25 bars ago on average** Any average of past prices is centred in the past. That delay is the price of smoothing.

**2. What is a whipsaw?**

- A. A very large trend move
- B. A crossover signal that reverses quickly, often in a sideways market
- C. A gap at the open

> [!success]- Answer
> **B. A crossover signal that reverses quickly, often in a sideways market** In ranges, averages cross back and forth; each false signal costs a small loss plus fees.

**3. What is the difference between an SMA and an EMA?**

- A. The EMA uses volume
- B. The EMA weights recent closes more; the SMA weights all N closes equally
- C. The SMA is always faster

> [!success]- Answer
> **B. The EMA weights recent closes more; the SMA weights all N closes equally** Exponential weighting makes the EMA react sooner to new moves.

---

Up: [[Academy Index]] · Previous: [[AC 5.4 Context - what kind of market is this|Context: what kind of market is this?]] · Next: [[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]]
