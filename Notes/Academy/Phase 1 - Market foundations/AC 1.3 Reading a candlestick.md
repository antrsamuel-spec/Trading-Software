---
tags: [academy, lesson]
lesson: candles
path: required
minutes: 7
source: frontend/src/academy/lessons/p1-3-candles.lesson
---

# 1.3 Reading a candlestick

> **In plain words:** Each candle packs four prices (open, high, low, close) for one period of time. Learn to read bodies, wicks and colours at a glance.

Up: [[Academy Index]] · Previous: [[AC 1.2 Ticks, points and what a move is worth|Ticks, points and what a move is worth]] · Next: [[AC 1.4 Timeframes|Timeframes]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.3 · about the Chart window tab |
| Demonstrations | 2 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Four prices in one shape
2. Colour and direction
3. Bodies and wicks tell a short story
4. Candles in the builder
5. Check yourself (3 questions)

## Step 1: Four prices in one shape

A candlestick (candle for short) summarises everything that traded during one period, for example five minutes, using just four prices:

1. **Open**: the first trade of the period.
2. **High**: the highest price traded.
3. **Low**: the lowest price traded.
4. **Close**: the last trade of the period.

![[fig-candle.svg]]
*Figure: Green candles closed higher than they opened; red candles closed lower.*

The thick part is the **body**: it spans from the open to the close. The thin lines above and below are the **wicks** (also called shadows). They reach the high and the low.

## Step 2: Colour and direction

The colour tells you the direction within that period only:

- **Green (rising)**: the close is above the open. Buyers ended the period ahead.
- **Red (falling)**: the close is below the open.

The colour says nothing about the previous candle. A green candle can still close below the previous candle's close if it opened even lower. Always read a candle in its context.

> [!example] On the chart: One candle, labelled
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks a recent candle with a clear body, highlighted, with its open, high, low and close marked and explained. A card beside the chart reads out the actual numbers.
>
> One recent candle with a clear body is highlighted. The labels mark its open, high, low and close; the card reads the numbers out.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

> [!tip] Tip
> Hover over any candle of a chart on the desktop: the readout at the top left shows its exact O, H, L, C and volume, in the time zone you chose at the top right.

## Step 3: Bodies and wicks tell a short story

A candle is a tiny summary of a fight between buyers and sellers:

- A **big body with small wicks** means one side was in control the whole time: the price moved and stayed moved.
- A **long upper wick** means buyers pushed the price up, but it fell back before the close: higher prices were **rejected**.
- A **long lower wick** means sellers pushed it down, then the price recovered.
- A **tiny body with wicks on both sides** (a "doji") means neither side won: the period ended near where it began.

> [!example] On the chart: Long wicks
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks the candles with the longest upper wick and the longest lower wick, where the price was pushed back. A card beside the chart reads out the actual numbers.
>
> The longest upper and lower wicks among recent candles are marked: the places where the price was pushed far and then came back.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

> [!info] What a candle cannot tell you
> Four numbers lose a lot of information. A candle cannot show:
>
> - **The order of events.** Did the price make its high before or after its low? Both paths produce the same candle. This matters in backtests: when a candle touches both a stop and a target, the app cannot know which came first, so it assumes the stop (the worse case).
> - **Who was aggressive.** A rising candle could come from eager buyers, or from sellers simply stepping away. Footprint charts (lesson [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]) open the candle up to show that.
> - **How much traded at each price.** Volume is a single number per candle; the footprint and the point of control show where inside the candle it happened.
>
> Candle patterns with names ("hammer", "engulfing", "shooting star") are popular. Tested on their own, most of them show little or no edge after costs. The signal lab (lesson [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]) can check any of them on real data in a minute.

## Step 4: Candles in the builder

Every part of a candle is available as an indicator in the strategy builder, so ideas like "a long lower wick" can be tested precisely:

| Builder indicator | What it measures |
|---|---|
| Close, Open, High, Low | The four prices |
| Bar range (high − low) | The full size of the candle |
| Candle body (close − open) | Positive for green, negative for red |
| Body as % of range | 100% = no wicks, near 0% = a doji |
| Upper wick, Lower wick | The length of each wick |

A rule such as "Lower wick is above 2 × Candle body" turns a visual idea into something the backtester can count.

## Check yourself

**1. A candle opens at 100, trades up to 104, down to 99 and closes at 101. What colour is it, and how long is the upper wick?**

- A. Red, 3 points
- B. Green, 3 points
- C. Green, 4 points

> [!success]- Answer
> **B. Green, 3 points** It closed (101) above its open (100), so it is green. The upper wick runs from the top of the body (101) to the high (104): 3 points.

**2. What does a long upper wick show?**

- A. Prices traded higher during the period but did not hold until the close
- B. The market will fall next
- C. Volume was high

> [!success]- Answer
> **A. Prices traded higher during the period but did not hold until the close** The wick only records that higher prices traded and were rejected before the close. Whether that predicts anything has to be tested.

**3. A candle touched both your stop and your target. What does the backtester assume?**

- A. The target was hit first
- B. The stop was hit first, because the candle cannot tell the order and the worse case is assumed
- C. The trade is ignored

> [!success]- Answer
> **B. The stop was hit first, because the candle cannot tell the order and the worse case is assumed** A candle has no record of which extreme came first, so the app takes the cautious side and assumes the stop.

---

Up: [[Academy Index]] · Previous: [[AC 1.2 Ticks, points and what a move is worth|Ticks, points and what a move is worth]] · Next: [[AC 1.4 Timeframes|Timeframes]]
