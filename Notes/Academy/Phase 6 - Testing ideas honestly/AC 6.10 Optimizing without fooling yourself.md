---
tags: [academy, lesson]
lesson: overfitting
path: required
minutes: 13
source: frontend/src/academy/lessons/p6-10-overfitting.lesson
---

# 6.10 Optimizing without fooling yourself

> **In plain words:** Trying many settings always finds one that looked great. In-sample versus out-of-sample, walk-forward and the stability map keep that honest.

Up: [[Academy Index]] · Previous: [[AC 6.9 The statistics you need|The statistics you need]] · Next: [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.10 · about the Optimize window tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.8 Reading backtest results|Reading backtest results]] and [[AC 6.9 The statistics you need|The statistics you need]]

> [!abstract]- Words used here
> - **Profit factor**: All money won, divided by all money lost.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The temptation
2. In-sample and out-of-sample
3. Walk-forward
4. Which values to try
5. Rank by: what each choice prefers
6. The stability map
7. Counting your trials honestly
8. Check yourself (3 questions)

## Step 1: The temptation

Every strategy has settings: how many bars to average, how far away the stop sits, which hours to trade. It is tempting to try dozens of combinations and keep whichever did best. That is **optimizing**.

The trap: try enough combinations and one will look great **by luck alone**. Flip 50 coins five times each, and one of them will probably land heads five times in a row. It is not a skilled coin. Settings chosen this way fit the past's random wiggles, not something that repeats. This is **overfitting**.

> [!warning] Careful
> The best in-sample result of an optimisation is always too optimistic. The question is never "which setting was best?" but "does anything still work on data the choice never saw?"

## Step 2: In-sample and out-of-sample

The Optimize window always splits history in two:

- **In-sample**: the first part, used to choose the settings.
- **Out-of-sample**: a later part the choice never saw. It is the honest exam.

Both are shown **side by side** for every setting tried. The table is sorted by the in-sample result, so you can see at a glance whether the in-sample winners are also good out-of-sample, or whether the ranking falls apart.

![[fig-split.svg]]
*Figure: Choose on the purple part, judge only on the green part.*

> [!example] In the app: Optimize window tab
> The *Show me* button opens the Optimize window tab and outlines the part described here.
>
> Step 3: the settings to vary, as lists of values separated by commas. At most 60 combinations in total, on purpose.

> [!example] In the app: Optimize window tab
> The *Show me* button opens the Optimize window tab and outlines the part described here.
>
> Step 4: the method (train/test split or walk-forward) and the split. Results always show in-sample beside out-of-sample.

## Step 3: Walk-forward

A single split depends on where you cut. **Walk-forward** repeats the process: choose the best setting on one stretch, test it on the next, step forward, and repeat. The out-of-sample pieces are joined into one combined result, which is the closest thing to how the strategy would have been used in real time.

| | Train/test split | Walk-forward |
|---|---|---|
| How | One cut: choose on the first part, test on the rest | Many cuts: choose, test on the next part, move on |
| Setting | **Train share**: 0.7 means 70 % to choose | **Folds**: how many rounds |
| Good for | A first look | Closer to real life |
| Weakness | Depends on one cut | Each part is short |

In the app, the history is cut into equal parts; each fold chooses the best setting on three consecutive parts and tests it on the part right after them, then the window moves on by one part. The result shows each fold's chosen setting and its out-of-sample outcome. More folds mean shorter parts with fewer trades. If the chosen setting jumps around wildly from fold to fold, the "best" setting is mostly noise.

> [!info] A real example from this project
> In a test run on 10 November 2026, the four combinations of the moving-average crossover all **lost** money in-sample and then all **made** money out-of-sample. The in-sample ranking said nothing about the out-of-sample ranking.
>
> That is not a reason to trust the out-of-sample half either: it was a few weeks of data. It shows how noisy these numbers are over short periods, and why the app keeps the two halves side by side instead of reporting one "best" number.

## Step 4: Which values to try

- Choose values **spread out**: 10, 20, 40 says more than 19, 20, 21.
- Vary **two** settings at a time. Then the stability map can be drawn.

## Step 5: Rank by: what each choice prefers

| Choice | Prefers | Danger |
|---|---|---|
| Net P&L | The most money | Often the riskiest setting |
| Sharpe | A smooth ride | Few trades can look smooth |
| Profit factor | Large wins per loss | Loves settings with very few trades |

Whichever you pick, look at the number of trades next to it.

## Step 6: The stability map

Vary two settings at once and the Optimize window draws a **stability map**: a coloured grid with one cell per combination.

- A **broad area of green** means the idea works across many nearby settings. That is what a real effect tends to look like.
- **One bright cell surrounded by red** is usually luck. Small changes destroy it, and the future will be a small change.
- **Good in-sample and bad unseen everywhere**: the idea does not work, or the market changed.

Prefer a setting in the middle of a broad good area over the single best cell.

> [!question] Practice: How many look good by luck?
> In the app this gives a new task with new numbers each time.

## Step 7: Counting your trials honestly

Every combination tried, every strategy idea tested and dropped, every tweak "just to see": all of them are trials. The more trials, the better the best one looks by chance. The robustness lab corrects for this with the **deflated Sharpe ratio** (lesson [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]); the app counts every different rule of your research question by itself and passes the number along. Ideas you tried in your head or in another program count too: add them in the research log.

## Check yourself

**1. Why is the best in-sample setting too optimistic?**

- A. Part of its result is luck, and choosing the best of many picks up the luckiest
- B. Because in-sample data is wrong
- C. Because the optimizer has a bug

> [!success]- Answer
> **A. Part of its result is luck, and choosing the best of many picks up the luckiest** Among many settings, the top one is partly there by chance. That luck does not repeat out-of-sample.

**2. The stability map shows one bright green cell surrounded by red. What does this suggest?**

- A. That cell is the setting to use
- B. The result is fragile and probably luck
- C. The strategy has no costs

> [!success]- Answer
> **B. The result is fragile and probably luck** Real effects tend to work across neighbouring settings. An isolated peak usually disappears with the smallest change.

**3. What makes walk-forward closer to real trading than a single split?**

- A. It uses more settings
- B. It repeatedly chooses on past data and tests on the following, unseen period
- C. It ignores costs

> [!success]- Answer
> **B. It repeatedly chooses on past data and tests on the following, unseen period** Like a trader re-optimising over time, it only ever uses data available before each test period.

---

Up: [[Academy Index]] · Previous: [[AC 6.9 The statistics you need|The statistics you need]] · Next: [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]
