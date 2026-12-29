---
tags: [academy, lesson]
lesson: builder-basics
path: required
minutes: 9
source: frontend/src/academy/lessons/p6-03-builder-basics.lesson
---

# 6.3 Building a strategy without code

> **In plain words:** The builder's stages, how a rule is put together, ALL versus ANY, and how to save, backtest and optimise what you built.

Up: [[Academy Index]] · Previous: [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]] · Next: [[AC 6.4 The Builder - every button and choice|The Builder: every button and choice]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.3 · about the Builder window tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.10 The anatomy of a trade setup|The anatomy of a trade setup]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. What the builder is
2. Anatomy of a rule
3. ALL or ANY
4. Saving, testing, optimising
5. Check yourself (3 questions)

## Step 1: What the builder is

The **Builder** window turns trading ideas into strategies the backtester can run, without writing code. You pick indicators from a searchable list (141 indicators, 185 choices counting their separate outputs) and combine them into rules such as "RSI is below 30" or "Close crosses above the 50-bar EMA".

A strategy is organised into **stages**, from top to bottom, matching the life of a trade:

![[fig-stages.svg]]
*Figure: Each stage can hold as many rules as you like.*

1. **When to trade (filters)**: conditions that must hold before any entry, such as trading hours, trend or volatility.
2. **Long entry**: when to buy.
3. **Short entry**: when to sell short.
4. **Exit rules**: when to close a position, besides stops and targets.
5. **Stops, targets and trailing stop**: protection for every trade.
6. **Position sizing**: fixed size, or sized from the risk (lesson [[AC 4.4 Position sizing|Position sizing]]).
7. **Risk limits**: close after N bars, a daily loss limit, a maximum number of entries per day.
8. **Save, backtest and optimize**.

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Stage 1, filters. Leave it empty to always allow entries.

## Step 2: Anatomy of a rule

Every rule compares a **left side** with a **right side** using an **operator**:

**[indicator] [operator] [indicator or number]**

- **Indicator**: type in the box to search ("boll up" finds the Bollinger upper band). Each indicator shows its settings, such as the period.
- **bars ago**: use an earlier value; 1 means the previous bar. "Close is above High, 1 bar ago" means a new high above the last bar.
- **×** (multiplier): scale a value; "Close is above SMA(50) × 1.01" means more than 1% above the average.
- **Number**: compare with a plain value instead of an indicator.

The operators:

| Operator | True when |
|---|---|
| is above / is at or above | left > right / left ≥ right |
| is below / is at or below | left < right / left ≤ right |
| equals / does not equal | left = right / left ≠ right |
| crosses above / crosses below | left was below (above) the right side on the previous bar and is above (below) now |
| is between / is outside | inside / outside a range given by two values (both ends count as inside) |
| has risen for N bars / has fallen for N bars | rose (fell) on each of the last N bars |

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Stage 2, long entry. Add a rule, choose an indicator, an operator and the right side.

## Step 3: ALL or ANY

Each stage has a switch:

- **ALL must be true**: every rule in the stage has to hold. Use it for combinations, such as "uptrend AND pullback".
- **ANY one is enough**: one true rule suffices. Use it for alternatives, such as exiting on "RSI above 70 OR 20 bars passed".

An empty entry stage means "never enter on this side", so a long-only strategy simply leaves the short entry empty.

> [!info] The two included examples
> The builder comes with two examples to study (both clearly labelled as examples, not recommendations):
>
> - **Example - RSI pullback in an uptrend**: filters "Close above its 200-bar average" and "ADX above 20" (a trend that is strong enough), enters long when RSI(2) drops below 10 (short-term weakness), exits when RSI(2) recovers above 70, with a 2 ATR stop and a 20-bar time exit.
> - **Example - Bollinger squeeze breakout**: on the previous bar the Bollinger Bands sat inside the Keltner Channels (a quiet "squeeze"), and volume is above average; long on a close above the upper band, short below the lower band; a 2.5 ATR trailing stop, a 2R target and at most 3 entries a day.
>
> Open one, read each stage, then press Backtest. It is the fastest way to see how a full definition fits together.

## Step 4: Saving, testing, optimising

- **Save** writes the strategy to the project's `strategies` folder, one file each, so it is kept with the project and appears in the Backtest window's strategy list.
- **Backtest** opens the Backtest window with the strategy and its own risk settings filled in.
- **Optimize** opens the Optimize window, where any number in your rules can be varied.

Every backtest of a builder strategy also runs the look-ahead check and shows **Look-ahead check passed**. Every indicator in the catalogue is tested automatically to make sure it only uses past bars.

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Stage 8: name, save, backtest or optimise. Write down in the description why the idea should work; it helps when you review results later.

## Check yourself

**1. Your entry stage has two rules and is set to ALL. When does the strategy enter?**

- A. Only when both rules are true on the same bar
- B. When either rule is true
- C. After both rules have been true at some point

> [!success]- Answer
> **A. Only when both rules are true on the same bar** ALL means every rule in the stage must hold at once. ANY would enter when either one holds.

**2. What does "Close is above High, 1 bar ago" mean?**

- A. The close is above today's high
- B. The close is above the previous bar's high
- C. The close rose for one bar

> [!success]- Answer
> **B. The close is above the previous bar's high** "bars ago" takes the value from that many bars earlier. 1 bar ago is the previous bar.

**3. How do you build a long-only strategy?**

- A. Set the short entry to ANY
- B. Leave the short entry stage empty
- C. Add a filter for long trades

> [!success]- Answer
> **B. Leave the short entry stage empty** An empty entry stage never triggers, so no short trades are taken.

---

Up: [[Academy Index]] · Previous: [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]] · Next: [[AC 6.4 The Builder - every button and choice|The Builder: every button and choice]]
