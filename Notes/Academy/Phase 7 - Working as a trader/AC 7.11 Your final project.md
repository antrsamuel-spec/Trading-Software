---
tags: [academy, lesson]
lesson: capstone
path: required
minutes: 15
source: frontend/src/academy/lessons/p7-11-capstone.lesson
---

# 7.11 Your final project

> **In plain words:** Do the whole job once, from an idea to a written verdict, and check your own work against a scoring list.

Up: [[Academy Index]] · Previous: [[AC 7.10 From practice to real money|From practice to real money]] · Next: [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | A tool of this app |
| Time | about 15 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.11 · about the Research, Builder, Backtest, Optimize and Robustness tabs |
| Demonstrations | 0 on the chart, 4 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.10 From practice to real money|From practice to real money]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Expectancy**: The average result of one trade after costs.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **DSR**: The chance that a result beats the best of many useless tries.
> - **IC**: How well a number's order matches the order of the later price changes, from −1 to +1.
> - **In-sample**: The older data used to choose or build something.
> - **Profit factor**: All money won, divided by all money lost.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. The task
2. Step 1: the idea (30 minutes)
3. Step 2: the signal (45 minutes)
4. Step 3: the rules (45 minutes)
5. Step 4: the backtest (45 minutes)
6. Step 5: settings (30 minutes)
7. Step 6: robustness (30 minutes)
8. Step 7: somewhere else (30 minutes)
9. Step 8: the verdict (45 minutes)
10. Score yourself
11. Check yourself (4 questions)

## Step 1: The task

Take **one** idea through every tool in this app and write a two-page report. Expect four to six hours over a week. You pass when the work is honest. The idea may well fail.

## Step 2: Step 1: the idea (30 minutes)

Write: who loses, why again, what would prove it wrong. Choose one of your own or a setup from this Academy **with one clear change**.

## Step 3: Step 2: the signal (45 minutes)

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> Test one number. Write down the prediction and the required t before you run.

Report: IC in-sample and unseen, spread against cost, verdict, signals tried.

If it is noise, you may stop here and write the report. A well-documented "no" is a full pass.

## Step 4: Step 3: the rules (45 minutes)

> [!example] In the app: Builder tab
> The *Show me* button opens the Builder tab and outlines the part described here.
>
> Build the simplest version. At most four rules.

Open three trades on the chart and check that they are what you meant.

## Step 5: Step 4: the backtest (45 minutes)

> [!example] In the app: Backtest tab
> The *Show me* button opens the Backtest tab and outlines the part described here.
>
> The longest window your timeframe allows. Real costs.

Report: trades, expectancy in R, profit factor, drawdown, costs paid, result without the best three trades.

## Step 6: Step 5: settings (30 minutes)

Two settings, spread-out values, walk-forward. Report the map in words: wide area, or single cell? Count all combinations as tries.

## Step 7: Step 6: robustness (30 minutes)

> [!example] In the app: Robustness tab
> The *Show me* button opens the Robustness tab and outlines the part described here.
>
> Enter the honest number of tries: signals, versions and combinations together.

Report: DSR, share of losing re-draws, worst 5 % drawdown, double costs.

## Step 8: Step 7: somewhere else (30 minutes)

Another coin, unchanged. Then an older period, unchanged.

## Step 9: Step 8: the verdict (45 minutes)

> **Idea** in one sentence. **Result** in three numbers. **What speaks against it.** **Verdict:** drop, park, or gate 2. **What I learned about my method of working.**

## Step 10: Score yourself

| Point | Yes = 1 |
|---|---|
| Reason written before testing | |
| Prediction written before the first run | |
| All tries counted | |
| Real costs | |
| Three trades checked on the chart | |
| Unseen data used once | |
| Result without the best three trades | |
| Another coin, unchanged | |
| A paragraph **against** your own idea | |
| Verdict follows from the numbers | |

**9 or 10**: you work like a researcher. **7 or 8**: repeat the missing points. **Below 7**: do it again with a new idea.

Ask a second person to read it. If they cannot repeat your test from the report, something is missing.

> [!tip] Tip
> Do this once a month for a year. Twelve honest verdicts teach more than a thousand hours of watching charts.

## Check yourself

**1. The signal test says noise. Can you still pass the project?**

- A. Yes, with an honest report
- B. No, you need a profitable idea
- C. Only if you try other signals until one works

> [!success]- Answer
> **A. Yes, with an honest report** The work is judged, and not the luck of the idea.

**2. Which tries go into the Robustness tab?**

- A. Only the last backtest
- B. All signals, versions and combinations you tried
- C. Only the winning ones

> [!success]- Answer
> **B. All signals, versions and combinations you tried** Leaving some out makes luck look like skill.

**3. Why check the result without the best three trades?**

- A. To make it look worse
- B. To see if a few lucky trades carry everything
- C. To lower the costs

> [!success]- Answer
> **B. To see if a few lucky trades carry everything** A method should not depend on three trades.

**4. What shows that the report is complete?**

- A. It is long
- B. Another person can repeat the test from it
- C. It shows a profit

> [!success]- Answer
> **B. Another person can repeat the test from it** Repeatable work can be checked.

---

Up: [[Academy Index]] · Previous: [[AC 7.10 From practice to real money|From practice to real money]] · Next: [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]]
