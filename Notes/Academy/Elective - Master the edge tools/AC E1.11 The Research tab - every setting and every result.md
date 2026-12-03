---
tags: [academy, lesson]
lesson: lab-mastery
path: optional
minutes: 14
source: frontend/src/academy/lessons/m1-11-lab-mastery.lesson
---

# E1.11 The Research tab: every setting and every result

> **In plain words:** What each setting does, how each number is calculated, and how to read the charts in the right order.

Up: [[Academy Index]] · Previous: [[AC E1.10 Positioning and gamma - every number and how to use it|Positioning and gamma: every number and how to use it]] · Next: [[AC E1.12 The Backtest tab - every setting and what it changes|The Backtest tab: every setting and what it changes]]

| | |
|---|---|
| Path | Master the edge tools · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 14 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.11 · about the Research tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **bp (basis point)**: 0.01 %.
> - **IC**: How well a number's order matches the order of the later price changes, from −1 to +1.
> - **In-sample**: The older data used to choose or build something.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. The question it answers
2. Step 1: market and window
3. Step 2: the signal
4. Step 3: settings
5. The verdict and the table
6. The charts, in this order
7. The four verdicts and what to do
8. Check yourself (4 questions)

## Step 1: The question it answers

"When this number was high or low, what did the price do **next**?"

The app decides at a candle's close, enters at the **next** open and leaves at the open after your horizon. That is how the backtester trades too, so there is no peeking.

## Step 2: Step 1: market and window

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> Symbol, timeframe, source and range.

- **More days**: more evidence, but older markets may have worked differently.
- **Shorter candles**: more rows, but smaller moves. The cost stays the same, so short candles have a harder job.
- Order-flow numbers are limited to 14 whole past days.

## Step 3: Step 2: the signal

Pick **one** number with its settings. Write your prediction down before you press the button: "higher values are followed by higher returns" or the opposite. A prediction made afterwards does not count.

## Step 4: Step 3: settings

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> How many bars later the result is measured. Several values are tested at once.

| Setting | Choices | What it changes |
|---|---|---|
| Horizons | for example 1, 3, 6, 12, 24 | How long the effect has to show itself |
| Buckets | 3, 5, 10 | How finely values are sorted |
| Unseen part | 20 to 50 % | How much data is kept for the exam |
| Signals tried so far | a count | How strong a result must be |

**Horizon:** on 5-minute bars, 12 is one hour. Longer horizons mean larger moves, but fewer independent cases.

**Buckets:** 3 gives many cases per group and a rough picture. 10 shows the extremes but has few cases in each. 5 is a good start.

**Unseen part:** larger means a better exam and less to learn from. It is always the **newest** part.

**Signals tried:** the app counts for you in this browser. Reset it only when you start a **new question**.

| Signals tried | Required t |
|---|---|
| 1 | 1.96 |
| 5 | 2.58 |
| 20 | 3.02 |
| 100 | 3.48 |

## Step 5: The verdict and the table

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> Run the test. The results appear below this step.

- **IC**: how well the order of the signal matches the order of the later returns, from −1 to +1. 0 is nothing, 0.05 is notable, 0.10 is rare. A **minus** sign is just as useful as a plus: it means the opposite direction.
- **t (independent)**: how unlikely the IC is by luck, using only cases that do not overlap.
- **IC unseen**: the exam. It should have the **same sign**.
- **Top − bottom unseen (bp)**: return of the highest bucket minus the lowest, on unseen data. Compare it with the cost of one round trip, shown above the table.

The app picks the horizon with the largest t **in-sample** as the best one. Looking at several horizons is also a form of trying, so do not trust a result that works at one horizon only.

## Step 6: The charts, in this order

1. **Buckets.** Best case: a staircase that looks alike in both colours. Only one tall bar in the middle is usually luck.
2. **Unseen bars next to in-sample bars.** Do they agree? If not, stop.
3. **Fading by horizon.** A smooth curve is believable. A zigzag is noise.
4. **Stability.** A steady slope is good. One big step means one lucky period.
5. **By hour.** Useful for ideas, dangerous for conclusions: 24 hours are 24 more chances to be lucky.

## Step 7: The four verdicts and what to do

| Verdict | What to do next |
|---|---|
| Promising | Try another coin and another period **without changing anything** |
| Real but smaller than costs | Use it as a filter, or try a longer horizon as a new, counted test |
| Unstable | Leave it |
| Noise | Leave it, and write it down |

> [!info] The exact formulas
> - Return: open[t + 1 + h] ÷ open[t + 1] − 1.
> - IC: Spearman rank correlation, so one extreme value cannot create it.
> - t = IC × √((n − 2) ÷ (1 − IC²)), where n counts every h-th bar only.
> - Required t: the normal distribution at 1 − 0.025 ÷ N after N signals (Bonferroni).
> - Bucket limits come from the in-sample part only.
> - Promising needs all three: t large enough, same sign on unseen data, and spread above cost.

> [!warning] Careful
> The unseen part is an exam only **once**. If you look at it, change the idea and look again, you are training on it.

## Check yourself

**1. An IC of −0.06 with the same sign on unseen data. Is that useless?**

- A. Yes, it is negative
- B. No. It means higher values were followed by lower returns
- C. Yes, it must be above 0.5

> [!success]- Answer
> **B. No. It means higher values were followed by lower returns** The sign is only the direction. Size and consistency matter.

**2. Only the middle bucket of five shows a high return. What is most likely?**

- A. A strong effect
- B. Luck. Real effects usually rise or fall step by step
- C. A data error

> [!success]- Answer
> **B. Luck. Real effects usually rise or fall step by step** A staircase is easier to believe than a single spike.

**3. You have tried 20 signals. About what t do you need?**

- A. 1.96
- B. About 3.0
- C. 10

> [!success]- Answer
> **B. About 3.0** With 20 tries the bar rises to 3.02.

**4. The result is promising. What is the best next step?**

- A. Trade it
- B. Test the same idea unchanged on another coin or period
- C. Adjust the settings until t is even larger

> [!success]- Answer
> **B. Test the same idea unchanged on another coin or period** A real effect should survive where it was not found.

---

Up: [[Academy Index]] · Previous: [[AC E1.10 Positioning and gamma - every number and how to use it|Positioning and gamma: every number and how to use it]] · Next: [[AC E1.12 The Backtest tab - every setting and what it changes|The Backtest tab: every setting and what it changes]]
