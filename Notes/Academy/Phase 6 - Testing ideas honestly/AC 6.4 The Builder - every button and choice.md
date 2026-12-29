---
tags: [academy, lesson]
lesson: builder-buttons
path: required
minutes: 12
source: frontend/src/academy/lessons/p6-04-builder-buttons.lesson
---

# 6.4 The Builder: every button and choice

> **In plain words:** Each control of the Builder from top to bottom, what its choices change, and the mistakes that are easy to make.

Up: [[Academy Index]] · Previous: [[AC 6.3 Building a strategy without code|Building a strategy without code]] · Next: [[AC 6.5 Three recipes, step by step|Three recipes, step by step]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.4 · about the Builder window tab |
| Demonstrations | 0 on the chart, 4 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.3 Building a strategy without code|Building a strategy without code]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The top row
2. The parts of one rule
3. ALL and ANY
4. Exit rules and the reverse box
5. Stop, target and trailing stop
6. Size and limits
7. Save, test, optimise
8. Check yourself (4 questions)

## Step 1: The top row

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> New starts an empty strategy. Save first if you want to keep the current one.

| Control | What it does |
|---|---|
| Saved strategies | Opens one you saved |
| New | Starts empty |
| Duplicate | Makes a copy. It exists only once you press Save |
| Delete | Removes the saved file after asking you |
| Name | Shown in the Backtest and Optimize lists |
| Notes | Your reason. Write it **before** testing |

Duplicate before you experiment. Then the original stays as it was.

## Step 2: The parts of one rule

| Control | Meaning | Easy mistake |
|---|---|---|
| Left indicator | The value you check | Wrong output, such as the upper band in place of the middle one |
| Its settings | For example 14 bars | Copying 14 everywhere without a reason |
| Bars ago | 0 is the finished candle, 1 the one before | Comparing a close with a high that includes itself |
| × | Multiplies the value | 1.01 means 1 % above, and 1 means unchanged |
| Operator | How the two sides are compared | "is above" is true on **every** such candle |
| Right side | Another indicator or a number | A fixed price such as 60,000, which is useless next year |

**"Is above" or "crosses above"?** Suppose the price stays above an average for 50 candles. "Is above" is true 50 times. "Crosses above" is true **once**. For an entry you usually want the cross. For a filter you usually want the state.

**"Has risen for N bars"** needs every single step up. With N = 5, four rises and one flat candle fail.

## Step 3: ALL and ANY

| Rules true | ALL | ANY |
|---|---|---|
| 0 of 3 | No | No |
| 1 of 3 | No | Yes |
| 3 of 3 | Yes | Yes |

You cannot mix them inside one stage. But the filter stage **and** the entry stage must both allow the trade. So "A and (B or C)" is: A as a filter, then B and C as entry rules with ANY.

## Step 4: Exit rules and the reverse box

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Separate rules close longs and shorts. They work on top of stops and targets.

**"An opposite entry signal reverses the position"**:

- **On**: a short signal while long closes the long and opens the short.
- **Off**: the short signal is ignored until you have no position.

On means you are nearly always in the market. That doubles the number of trades and the costs. Test both.

## Step 5: Stop, target and trailing stop

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Protective orders for every entry.

| Choice | Behaves like |
|---|---|
| ATR stop | Wide on wild days, tight on calm ones |
| Points | Always the same distance |
| Percent | The same share of the price |
| R target | A multiple of the stop distance, so it needs a stop |
| Trailing stop | Follows the best price and never moves back |

A stop and a trailing stop can both be active. The nearer one acts.

A trailing stop of 1 ATR is hit by noise. One of 5 ATR gives back a lot. Try a small, a medium and a large value, and count three tries.

## Step 6: Size and limits

- **Fixed quantity**: whole coins, at least 1. One Bitcoin is a large position, so read the result in points or percent, and choose a fitting starting capital.
- **Risk % of equity**: the size follows from the stop. Needs a stop.
- **Close after N bars**: the time limit. 0 is off.
- **Daily loss limit ($)**: stops entries for the day.
- **Max entries per day**: prevents a rule from firing again and again in a choppy hour.

## Step 7: Save, test, optimise

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Choose the market here. The line below counts your rules and the settings that can be varied.

| Button | What happens |
|---|---|
| Save | Keeps the strategy and prints it as a sentence. **Read that sentence.** It shows what the app understood |
| Save and backtest | Opens Backtest, filled in |
| Save and optimize | Opens Optimize, and any number in your rules can be varied |

The line "settings that can be optimized" is a warning as much as a feature. A strategy with 12 numbers can be fitted to anything.

> [!info] A quick test of your own rules
> Before looking at profit, check that the rules do what you think. Run a short backtest, open the trade list, pick three trades and find them on the chart. Is the entry candle really the one you meant? This takes five minutes and catches most mistakes, such as a wrong output or "is above" in place of "crosses above".

## Check yourself

**1. Price has been above its average for 50 candles. How often does "crosses above" become true in that time?**

- A. 50 times
- B. Once at most
- C. Never

> [!success]- Answer
> **B. Once at most** A cross is the moment of change.

**2. You want "A and (B or C)". How do you build it?**

- A. A as a filter, B and C as entry rules with ANY
- B. All three as entry rules with ALL
- C. All three as filters with ANY

> [!success]- Answer
> **A. A as a filter, B and C as entry rules with ANY** Filter and entry stage must both allow the trade.

**3. You press Duplicate and change some numbers. Is the copy kept?**

- A. Yes, at once
- B. Only after you press Save
- C. It replaces the original

> [!success]- Answer
> **B. Only after you press Save** A copy exists only once it is saved.

**4. Why read the sentence after saving?**

- A. It shows the profit
- B. It shows what the app understood from your rules
- C. It checks the spelling

> [!success]- Answer
> **B. It shows what the app understood from your rules** Mistakes are easy to spot in words.

---

Up: [[Academy Index]] · Previous: [[AC 6.3 Building a strategy without code|Building a strategy without code]] · Next: [[AC 6.5 Three recipes, step by step|Three recipes, step by step]]
