---
tags: [academy, lesson]
lesson: structure
path: required
minutes: 7
source: frontend/src/academy/lessons/p5-01-structure.lesson
---

# 5.1 Trends, ranges and swing points

> **In plain words:** The vocabulary of market structure: swing highs and lows, higher highs and lower lows, trends and ranges, made precise enough to test.

Up: [[Academy Index]] · Previous: [[AC 4.12 Notes, files and a copy of everything|Notes, files and a copy of everything]] · Next: [[AC 5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.1 · about the Chart window and Builder window tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 1.3 Reading a candlestick|Reading a candlestick]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Swing highs and swing lows
2. Trend structure
3. Trend or range: why it matters
4. Check yourself (3 questions)

## Step 1: Swing highs and swing lows

Prices zigzag. The turning points of the zigzag are **swings**:

- A **swing high** is a bar whose high is higher than the bars on either side of it.
- A **swing low** is a bar whose low is lower than the bars on either side.

How many bars on each side is a choice. A common definition (and the one in the demonstration) uses 3 bars on each side. More bars find fewer, more important swings.

> [!warning] Careful
> A swing high can only be confirmed **after** the bars to its right have finished. With 3 bars on each side, you know about a swing 3 bars after it happened. A strategy that acts on a swing at the bar where it occurred is peeking into the future (lesson [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).

## Step 2: Trend structure

Comparing each swing with the previous one of the same kind gives four labels:

| Label | Meaning |
|---|---|
| **HH**, higher high | This swing high is above the previous swing high |
| **LH**, lower high | Below the previous swing high |
| **HL**, higher low | This swing low is above the previous swing low |
| **LL**, lower low | Below the previous swing low |

- **Uptrend**: higher highs and higher lows.
- **Downtrend**: lower highs and lower lows.
- **Range**: a mix, with highs and lows roughly level.

![[fig-structure.svg]]
*Figure: In an uptrend, each high beats the last and each low holds above the last.*

> [!example] On the chart: Swing highs and lows
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks confirmed swing highs and lows, labelled higher high (HH), lower high (LH), higher low (HL) and lower low (LL). A card beside the chart reads out the actual numbers.
>
> Confirmed swing highs and lows on real data, labelled HH, LH, HL and LL. The card reads the latest structure.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

## Step 3: Trend or range: why it matters

Many strategies work in one kind of market and lose in the other:

- **Trend-following** rules (breakouts, crossovers) do well in trends and suffer whipsaws in ranges.
- **Mean-reversion** rules (buy weakness, sell strength) do well in ranges and get run over in trends.

So a common improvement is a **regime filter**: a rule that decides which kind of market you are in. Builder indicators that measure trendiness:

| Indicator | Reads |
|---|---|
| ADX / DMI | Trend strength (ADX above 20–25 is often called trending) |
| Choppiness index | High = choppy range, low = trending |
| Efficiency ratio (Kaufman) | Net move ÷ total path: near 1 = straight trend, near 0 = noise |
| Linear regression R squared | How well a straight line fits recent prices |
| Donchian Channels | Highest high and lowest low over N bars: breakouts above or below |

> [!info] Structure is clearer in hindsight
> Looking at a finished chart, trends and ranges seem obvious. In real time they are not: every trend looks like a range at its start, and every range has moves that look like the start of a trend. That is why structure rules need testing on unseen data like any other rule, and why confirmation lag (the bars needed to confirm a swing) is unavoidable.
>
> The included example **Channel breakout with ATR stop** buys a close above the highest high of the last N bars (a Donchian breakout), a classic trend rule.

## Check yourself

**1. With 3 bars on each side, when is a swing high confirmed?**

- A. On the bar where it happens
- B. Three bars later, once the bars to its right have finished
- C. At the end of the day

> [!success]- Answer
> **B. Three bars later, once the bars to its right have finished** The definition needs the 3 bars after it, so it can only be known 3 bars later.

**2. A market makes a higher high followed by a lower low. What does that suggest?**

- A. A clean uptrend
- B. A clean downtrend
- C. No clean trend: a mixed structure, typical of a range or a turning point

> [!success]- Answer
> **C. No clean trend: a mixed structure, typical of a range or a turning point** An uptrend needs higher highs and higher lows; a lower low breaks that pattern.

**3. Why add a regime filter to a strategy?**

- A. Many rules only work in trends or only in ranges, and the filter keeps them out of the wrong market
- B. To reduce costs
- C. To trade more often

> [!success]- Answer
> **A. Many rules only work in trends or only in ranges, and the filter keeps them out of the wrong market** Trend rules suffer in ranges and mean-reversion rules suffer in trends. A filter like ADX tries to tell the two apart.

---

Up: [[Academy Index]] · Previous: [[AC 4.12 Notes, files and a copy of everything|Notes, files and a copy of everything]] · Next: [[AC 5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]]
