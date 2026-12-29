---
tags: [academy, lesson]
lesson: volatility
path: required
minutes: 7
source: frontend/src/academy/lessons/p5-03-volatility.lesson
---

# 5.3 ATR and Bollinger Bands

> **In plain words:** Volatility is how much the market moves. ATR measures it in points; Bollinger Bands draw it around an average. Both adapt stops and signals to the market.

Up: [[Academy Index]] · Previous: [[AC 5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]] · Next: [[AC 5.4 Context - what kind of market is this|Context: what kind of market is this?]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.3 · about the Chart window, Builder window and Backtest window tabs |
| Demonstrations | 2 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]]

> [!abstract]- Words used here
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Volatility: how much the market moves
2. ATR: average true range
3. Bollinger Bands
4. Check yourself (3 questions)

## Step 1: Volatility: how much the market moves

**Volatility** describes the size of price moves, regardless of direction. A calm week might see Bitcoin move 1.5% a day; a turbulent week, 6%. Almost everything in trading scales with volatility: sensible stop distances, expected profits, position sizes and the costs as a share of a move.

Volatility also **clusters**: calm periods tend to follow calm periods, and wild periods follow wild ones. That makes recent volatility a useful guide to near-term volatility, which is not true of direction.

## Step 2: ATR: average true range

The **true range** of a bar is the largest of:

- high − low,
- |high − previous close|,
- |low − previous close|.

So a gap between bars is included. The **ATR** is the average true range over the last N bars (14 by default).

There are two common ways to average it, and the app uses both, so it is worth knowing: the builder's **ATR - average true range** indicator uses Wilder's smoothing (each new bar counts 1/N, older bars fade gradually); the ATR stops in the Backtest risk step and in the breakout example use a **simple** average of the last N true ranges. The two give similar but not identical values.

> [!example] On the chart: Average true range
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks lines one ATR above and below the latest close, with the 14-bar ATR in points and dollars. A card beside the chart reads out the actual numbers.
>
> Lines one ATR above and below the latest close, with the 14-bar ATR in points and dollars per coin.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

Uses of ATR in this app:

- **Stops in ATR**: a stop 2 × ATR away adapts automatically to the market (lesson [[AC 4.3 Stops, targets and R|Stops, targets and R]]).
- **Sizing**: with risk % sizing, a wider ATR stop means a smaller position, so the money at risk stays the same (lesson [[AC 4.4 Position sizing|Position sizing]]).
- **Filters**: "ATR as % of price is above X" restricts a strategy to active markets. The builder's **NATR** is ATR as a percentage of price, which compares across markets.

> [!question] Practice: True range
> In the app this gives a new task with new numbers each time.

## Step 3: Bollinger Bands

**Bollinger Bands** draw volatility around an average:

- **middle band**: a 20-bar SMA;
- **upper and lower bands**: 2 standard deviations above and below it.

When volatility rises, the bands widen; when the market calms, they narrow.

![[fig-bands.svg]]
*Figure: Narrow bands: a quiet market. Wide bands: a volatile one.*

> [!example] On the chart: Bollinger Bands
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks a 20-bar average with bands two standard deviations above and below, and the closes outside the bands. A card beside the chart reads out the actual numbers.
>
> The bands on real data, with closes outside them marked. Notice how the band width changes over time.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

Common readings, all to be tested:

- **Closes outside the bands**: either a breakout (trend following) or an overextension (mean reversion), depending on the market.
- **A squeeze**: very narrow bands, often defined as Bollinger Bands inside the Keltner Channels. Quiet periods tend to be followed by more active ones, though not in a known direction. The builder's **Squeeze** indicator gives 1 when it is on; the included example strategy *Bollinger squeeze breakout* uses it.
- **%B** and **width**: the builder's Bollinger outputs include where the close sits in the bands (percent_b) and how wide they are (width).

> [!info] Standard deviation in two sentences
> The standard deviation measures how spread out values are around their average: about two thirds of values fall within one standard deviation, and about 95% within two, **if** they follow a normal bell curve. Market returns have fatter tails than that, so closes outside 2-standard-deviation bands happen more often than 5% of the time.

## Check yourself

**1. Yesterday's close was 100. Today's high is 103 and low is 101. What is today's true range?**

- A. 2
- B. 3
- C. 1

> [!success]- Answer
> **B. 3** The candidates are high − low = 2, |103 − 100| = 3 and |101 − 100| = 1. The largest is 3: the gap up is included.

**2. Why use a stop of 2 × ATR rather than a fixed 5 points?**

- A. It adapts to how much the market is currently moving
- B. It is always closer to the entry
- C. ATR stops never slip

> [!success]- Answer
> **A. It adapts to how much the market is currently moving** In wild markets the stop widens and in calm markets it tightens, so it is less likely to sit inside normal noise.

**3. Bollinger Bands become very narrow. What does that usually indicate?**

- A. The price will rise
- B. Volatility has been low; more active periods often follow, in no known direction
- C. The data is missing

> [!success]- Answer
> **B. Volatility has been low; more active periods often follow, in no known direction** Narrow bands mean low recent volatility. A squeeze says something about the size of future moves, not their direction.

---

Up: [[Academy Index]] · Previous: [[AC 5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]] · Next: [[AC 5.4 Context - what kind of market is this|Context: what kind of market is this?]]
