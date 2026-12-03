---
tags: [academy, lesson]
lesson: proof-buttons
path: optional
minutes: 12
source: frontend/src/academy/lessons/m1-13-proof-buttons.lesson
---

# E1.13 Optimize and Robustness: every setting

> **In plain words:** How to search for settings without fooling yourself, and how to read each robustness test.

Up: [[Academy Index]] · Previous: [[AC E1.12 The Backtest tab - every setting and what it changes|The Backtest tab: every setting and what it changes]] · Next: [[AC E1.14 Your practice plan - from watching to proof|Your practice plan: from watching to proof]]

| | |
|---|---|
| Path | Master the edge tools · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.13 · about the Optimize and Robustness tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **DSR**: The chance that a result beats the best of many useless tries.
> - **In-sample**: The older data used to choose or build something.
> - **Profit factor**: All money won, divided by all money lost.
> - **PSR**: The chance that the true Sharpe ratio is above zero.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Optimize: what it really does
2. Settings to vary
3. Method
4. Rank by
5. Reading the stability map
6. Robustness: the three settings
7. Test A: luck from searching
8. Test B: the same trades, drawn again
9. Test C: another order
10. Test D: higher costs
11. A path from idea to belief
12. Check yourself (4 questions)

## Step 1: Optimize: what it really does

It runs your strategy with many settings on the **older** part of the data and shows how each one did on the **newer** part. The goal is to learn whether the idea works **around** your setting. Finding the single best one is not the goal.

## Step 2: Settings to vary

> [!example] In the app: Optimize tab
> The *Show me* button opens the Optimize tab and outlines the part described here.
>
> Type values separated by commas. At most 60 combinations.

- Choose values **spread out**: 10, 20, 40 says more than 19, 20, 21.
- Vary **two** settings at a time. Then the stability map can be drawn.
- Every combination counts as one try.

## Step 3: Method

> [!example] In the app: Optimize tab
> The *Show me* button opens the Optimize tab and outlines the part described here.
>
> Train/test split or walk-forward.

| | Train/test split | Walk-forward |
|---|---|---|
| How | One cut: choose on the first part, test on the rest | Many cuts: choose, test on the next part, move on |
| Setting | **Train share**: 0.7 means 70 % to choose | **Folds**: how many rounds |
| Good for | A first look | Closer to real life |
| Weakness | Depends on one cut | Each part is short |

A fold chooses on three parts and tests on the next one. More folds means shorter parts with fewer trades.

## Step 4: Rank by

| Choice | Prefers | Danger |
|---|---|---|
| Net P&L | The most money | Often the riskiest setting |
| Sharpe | A smooth ride | Few trades can look smooth |
| Profit factor | Large wins per loss | Loves settings with very few trades |

Whichever you pick, look at the number of trades next to it.

## Step 5: Reading the stability map

- **A wide good area**: the idea does not depend on one exact value.
- **A single bright cell**: luck.
- **Good in-sample, bad unseen everywhere**: the idea does not work, or the market changed.

Pick from the **middle** of the good area, even if another cell earned more.

## Step 6: Robustness: the three settings

> [!example] In the app: Robustness tab
> The *Show me* button opens the Robustness tab and outlines the part described here.
>
> Runs, seed and the number of settings you tried.

| Setting | What it does | Advice |
|---|---|---|
| Monte Carlo runs | How many random versions are made | 2,000 is fine. More makes the numbers steadier, not better |
| Random seed | The starting point of the dice | Change it once. Conclusions must not change |
| Settings tried | How much luck to subtract | Be honest, including ideas you dropped |

## Step 7: Test A: luck from searching

- **PSR**: the chance that the true Sharpe is above zero.
- **DSR**: the chance that it beats the best of many **useless** tries.

95 % or more is strong. 80 to 95 % is some evidence. Below 80 %, luck explains it as well as skill.

Try it: run once with 1 try and once with your real number. The gap shows how much of your result came from searching.

## Step 8: Test B: the same trades, drawn again

Trades are drawn at random with repeats, thousands of times. Look at **how often it loses money**, and at the 5th percentile. If one or two trades make the profit, many versions lose.

It cannot invent trades you never had. If your past had no crash, neither does this test.

## Step 9: Test C: another order

The same trades are shuffled. Profit stays the same, but the worst drop changes. Plan for the **worst 5 %**, because your real order will differ from the past.

## Step 10: Test D: higher costs

Fees and slippage are doubled and tripled. An idea that dies at double costs has no room for error.

> [!info] Why trades in a row matter
> Tests B and C treat trades as independent. If your losses come in clusters, for example in certain market phases, the real drop can be **worse** than shown. Look at the equity curve for clusters.

## Step 11: A path from idea to belief

1. Written idea with a reason.
2. Research tab: not noise, larger than costs.
3. Backtest with a fixed size and real costs.
4. Optimize: a wide good area.
5. Robustness: A to D passed with honest numbers.
6. Another coin or period, unchanged.
7. Paper trading for weeks, written down.
8. Smallest real size, if at all.

Most ideas stop at step 2. That saves you time and money.

## Check yourself

**1. Which setting should you choose from a stability map?**

- A. The single best cell
- B. One in the middle of a wide good area
- C. The one with the fewest trades

> [!success]- Answer
> **B. One in the middle of a wide good area** The future will differ a little, and the middle of a wide area survives small changes.

**2. You raise the Monte Carlo runs from 2,000 to 20,000. What improves?**

- A. The strategy
- B. Only how steady the test's numbers are
- C. The number of trades

> [!success]- Answer
> **B. Only how steady the test's numbers are** The same trades are used. More runs reduce the test's own randomness.

**3. You change the random seed and the conclusion flips. What does that mean?**

- A. The seed is wrong
- B. The conclusion was too close to call
- C. The app has an error

> [!success]- Answer
> **B. The conclusion was too close to call** A firm conclusion does not depend on the dice.

**4. Why can the real drawdown be worse than test C shows?**

- A. Losses can come in clusters, and shuffling breaks clusters apart
- B. Fees are ignored
- C. The test uses too many runs

> [!success]- Answer
> **A. Losses can come in clusters, and shuffling breaks clusters apart** Shuffling assumes trades are independent of each other.

---

Up: [[Academy Index]] · Previous: [[AC E1.12 The Backtest tab - every setting and what it changes|The Backtest tab: every setting and what it changes]] · Next: [[AC E1.14 Your practice plan - from watching to proof|Your practice plan: from watching to proof]]
