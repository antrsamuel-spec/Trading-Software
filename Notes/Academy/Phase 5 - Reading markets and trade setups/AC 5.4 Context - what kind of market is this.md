---
tags: [academy, lesson]
lesson: context
path: required
minutes: 11
source: frontend/src/academy/lessons/p5-04-context.lesson
---

# 5.4 Context: what kind of market is this?

> **In plain words:** A fixed five-step reading of any market, from the big chart down, before you think about a trade.

Up: [[Academy Index]] · Previous: [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]] · Next: [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.4 · about the Chart tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]], [[AC 5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]] and [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **ATR**: The average size of recent candles, gaps included.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Open interest**: How many contracts are open right now.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The same candle means different things
2. Step 1: the big chart
3. Step 2: quiet or wild
4. Step 3: who is positioned how
5. Step 4: the clock
6. Step 5: the small chart, last
7. Four market types
8. Make it a rule
9. Your two-minute card
10. Check yourself (4 questions)

## Step 1: The same candle means different things

A large green candle at the bottom of a range, in the middle of a trend, and after a 40 % rise are three different events.

**Context** is everything around the candle. A professional reads it first and the candle last.

## Step 2: Step 1: the big chart

Open the daily or 4-hour chart. Answer:

- Is it making higher highs and higher lows, lower ones, or neither ([[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]])?
- Where is the price inside its range of the last 20 days: top, middle or bottom?
- Which obvious levels are near ([[AC 5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]])?

> [!example] On the chart: Swing highs and lows
> **In the app:** this step's *Show on the chart* button opens **BTC** on **daily candles** and marks confirmed swing highs and lows, labelled higher high (HH), lower high (LH), higher low (HL) and lower low (LL). A card beside the chart reads out the actual numbers.
>
> Read the labels from left to right. Then say in one word: up, down or sideways.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1D.

## Step 3: Step 2: quiet or wild

Compare today's movement with normal. **NATR** (ATR as a percentage of price) makes this comparable over time.

| Volatility | What often goes with it | Change for you |
|---|---|---|
| Very low | Ranges, small targets | Costs eat a larger share |
| Normal | Anything | Nothing |
| Very high | Jumps, wide spreads | Wider stops, smaller size |

Low volatility tends to be followed by higher volatility **at some point**. Nobody knows which day, or which way.

## Step 4: Step 3: who is positioned how

For Binance coins, look at funding and open interest ([[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]). Is one side crowded? If yes, a move against it can be forced and fast.

## Step 5: Step 4: the clock

- **Scheduled news** in the next hours? ([[AC 4.9 The event calendar|The event calendar]])
- **Hour of the day**: some hours are much busier than others ([[AC 1.5 Trading hours and the crypto day|Trading hours and the crypto day]]).
- **Weekend**: books are often thinner.

## Step 6: Step 5: the small chart, last

Only now look at 15 minutes or 5 minutes. Ask: does the small chart agree with the big one?

| Big chart | Small chart | Name for it |
|---|---|---|
| Up | Up | Trend with you |
| Up | Down | Pullback, or the start of a turn |
| Sideways | Up | A swing inside the range |
| Sideways | Breaks the edge | Breakout, or a failed one |

Rows 2 and 4 each have **two** readings. You cannot tell which is right at that moment. A trade plan must say what you do in **both** cases.

## Step 7: Four market types

| Type | Looks like | What tends to fit | What tends to fail |
|---|---|---|---|
| Quiet trend | Steady steps one way | Pullbacks | Betting against it |
| Wild trend | Large candles one way | Small size, wide stops | Tight stops |
| Quiet range | Back and forth, small | Little, because costs weigh | Breakouts |
| Wild range | Back and forth, large | Trades at the edges | Trading in the middle |

"Tends to" is a hypothesis. Measure it on your market before you use it.

## Step 8: Make it a rule

"Looks like a trend" cannot be tested. These can, with Builder indicators:

| Type | Example rule |
|---|---|
| Trend | `Efficiency ratio (Kaufman)` over 20 bars above 0.4 |
| Range | `Choppiness index` above 60 |
| Wild | `Volatility ratio (short ATR / long ATR)` above 1.5 |
| Quiet | The same ratio below 0.7 |

The numbers are starting points. Every time you change one, count it as a try.

> [!info] Do filters help?
> A filter removes trades. If it removes random ones, the average stays the same and you have fewer of them, which makes the result **less** certain. A filter is only worth it if the removed trades were clearly worse, also on unseen data. Always compare "with" and "without", and look at the number of trades in both.

## Step 9: Your two-minute card

Write this before every session:

> Big chart: up / down / sideways. Volatility: low / normal / high. Crowded: longs / shorts / nobody. News: time. Levels: two above, two below. **What would change my mind: …**

## Check yourself

**1. What do you look at first?**

- A. The newest 1-minute candle
- B. The big chart
- C. The trade list

> [!success]- Answer
> **B. The big chart** Small moves only make sense inside the large picture.

**2. The big chart is up and the small one is down. What do you know?**

- A. It is a buying chance
- B. The trend has ended
- C. It may be a pullback or a turn, so you need a plan for both

> [!success]- Answer
> **C. It may be a pullback or a turn, so you need a plan for both** At that moment the two look alike.

**3. A filter cuts your trades from 200 to 25, and the average result rises. What is the risk?**

- A. 25 trades are few, so the better average may be luck
- B. The costs rise
- C. There is none

> [!success]- Answer
> **A. 25 trades are few, so the better average may be luck** Fewer trades mean more uncertainty.

**4. Volatility doubles. You keep the same money at risk. What changes?**

- A. Nothing
- B. The stop gets wider and the position smaller
- C. The position gets larger

> [!success]- Answer
> **B. The stop gets wider and the position smaller** Risk stays the same only if size shrinks when the stop widens.

---

Up: [[Academy Index]] · Previous: [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]] · Next: [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]]
