---
tags: [academy, lesson]
lesson: setup-pullback
path: required
minutes: 10
source: frontend/src/academy/lessons/p5-11-setup-pullback.lesson
---

# 5.11 Setup 1: the pullback in a trend

> **In plain words:** The full form for joining a trend after a pause, with a worked trade, the ways it fails, and how to test it.

Up: [[Academy Index]] · Previous: [[AC 5.10 The anatomy of a trade setup|The anatomy of a trade setup]] · Next: [[AC 5.12 Setup 2 - the breakout|Setup 2: the breakout]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.11 · about the Builder tab |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.10 The anatomy of a trade setup|The anatomy of a trade setup]], [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]] and [[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **ATR**: The average size of recent candles, gaps included.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The reason
2. The form
3. A worked trade
4. How it fails
5. Reading the order flow (optional)
6. Build and test it
7. Check yourself (4 questions)

## Step 1: The reason

In a trend, some traders missed the move and wait for a better price. Others take profit, which causes a dip. When the profit-taking ends, the waiting buyers push the price on.

**Who loses?** Short sellers who sold into the dip and must buy back.

**Why might it end?** Each dip has fewer waiting buyers. The last pullback of a trend is the first leg of the fall. At the time, both look the same.

## Step 2: The form

| Part | Rule (1-hour candles, long side) |
|---|---|
| Context | Close above `EMA` 100, and `Efficiency ratio (Kaufman)` 20 above 0.3 |
| Trigger | `RSI` 3 was below 20 one bar ago, and closes above 20 now |
| Entry | Next open |
| Invalidation | 2 × ATR below the entry |
| Target | 2 R |
| Time limit | 24 candles |
| Size | 0.5 % at risk |

Mirror everything for shorts, or leave shorts out. Decide it **before** testing.

> [!example] On the chart: RSI extremes
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks the start of every stretch where the 14-bar RSI fell below 30 or rose above 70, and the current RSI. A card beside the chart reads out the actual numbers.
>
> Find the green marks inside a rising market. Those are dips. Now find the green marks in a falling market: the same signal, and a worse idea.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

## Step 3: A worked trade

Numbers are invented. Close $60,250 above its EMA 100 at $58,900. RSI 3 went from 14 to 33. ATR is $300.

- Entry at the next open: $60,300
- Stop: 60,300 − 2 × 300 = **$59,700**
- Target: 60,300 + 2 × 600 = **$61,500**
- Cost: about $60

| Outcome | Result per coin | In R |
|---|---|---|
| Target | 1,200 − 60 = $1,140 | +1.9 |
| Stop | −600 − 60 = −$660 | −1.1 |
| Time limit at $60,450 | 150 − 60 = $90 | +0.15 |

Break-even win rate for target or stop alone: 660 ÷ 1,800 = **37 %**. So after costs a "2 R" trade needs 37 % and not 33 %.

## Step 4: How it fails

| Failure | What it looks like | Possible defence |
|---|---|---|
| Trend is over | Dip goes on | The stop |
| Dip too deep | Breaks the last swing low | Skip if the last low broke |
| News | Jumps past the stop | No entries near scheduled news |
| Chop | Trigger again and again | Context filter, limit entries per day |

## Step 5: Reading the order flow (optional)

On the footprint of the turning candle, a believer wants to see: selling that no longer moves the price, then buying that does. This is effort and result ([[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]).

In the Builder: `Delta as % of volume` above 0 on the trigger candle. Test with and without it. Order-flow tests reach back 14 days at most, so expect few trades.

## Step 6: Build and test it

> [!example] In the app: Builder tab
> The *Show me* button opens the Builder tab and outlines the part described here.
>
> Stage 1: add the two context rules here, with ALL must be true.

1. **Research**: is RSI 3 followed by anything at all on this coin ([[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]])?
2. **Builder**: enter the form. Fixed size.
3. **Backtest**: BTC 1h, 365 days. Read the warnings and the number of trades first.
4. **Vary one thing**: stop 1.5, 2 and 3 ATR. Look for a wide good area.
5. **Robustness** with the honest number of tries.
6. **Unchanged** on ETH, and on an older period.

Write down before step 3 what result would make you **drop** it.

> [!info] Why RSI 3 and not RSI 14?
> A dip in a trend lasts a few candles. A 14-bar RSI moves too slowly to notice it, and rarely falls below 30 in a strong trend. A 3-bar RSI reaches extremes often. So the two settings ask different questions: "is there a short dip?" and "has it been weak for a while?" Pick the setting from the idea. Do not pick it from the result.

## Check yourself

**1. What is the risk behind every pullback trade?**

- A. Costs are higher in trends
- B. This dip may be the beginning of the fall
- C. RSI stops working

> [!success]- Answer
> **B. This dip may be the beginning of the fall** A pullback and a turn look alike at first.

**2. Entry $60,300, stop $59,700, cost $60. How much do you lose per coin at the stop?**

- A. $600
- B. $540
- C. $660

> [!success]- Answer
> **C. $660** The price move plus the cost.

**3. A green RSI mark appears in a falling market. Does the setup apply?**

- A. No, the context rule is not met
- B. Yes, RSI is low
- C. Yes, with more leverage

> [!success]- Answer
> **A. No, the context rule is not met** Context comes before the trigger.

**4. When do you decide what result would make you drop the idea?**

- A. After the backtest
- B. Before the backtest
- C. After trading it

> [!success]- Answer
> **B. Before the backtest** Otherwise you will find a reason to keep it.

---

Up: [[Academy Index]] · Previous: [[AC 5.10 The anatomy of a trade setup|The anatomy of a trade setup]] · Next: [[AC 5.12 Setup 2 - the breakout|Setup 2: the breakout]]
