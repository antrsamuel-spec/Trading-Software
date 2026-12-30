---
tags: [academy, lesson]
lesson: journal
path: required
minutes: 15
source: frontend/src/academy/lessons/p7-04-journal.lesson
---

# 7.4 Journal and review: learning from your own record

> **In plain words:** What to record for each trade, which numbers to calculate, and a monthly review that leads to one change.

Up: [[Academy Index]] · Previous: [[AC 7.3 Managing open trades|Managing open trades]] · Next: [[AC 7.5 The mental side of trading|The mental side of trading]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 15 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.4 · about the Backtest window and Terminal tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.3 Managing open trades|Managing open trades]] and [[AC 6.9 The statistics you need|The statistics you need]]

> [!abstract]- Words used here
> - **Expectancy**: The average result of one trade after costs.
> - **MAE / MFE**: The worst and the best point of a trade while it was open.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Profit factor**: All money won, divided by all money lost.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Why most journals fail
2. One line per trade
3. The numbers
4. Is +0.05 R real?
5. What 20 trades **can** tell you
6. Split the list
7. The monthly review
8. Keep it in the app
9. Check yourself (4 questions)

## Step 1: Why most journals fail

They record feelings and prices and never get counted. A journal is useful when it can answer: **what should I change next month?**

## Step 2: One line per trade

| Group | Columns |
|---|---|
| Plan | Date, market, setup, grade, entry, stop, target, size |
| Result | Exit, reason for exit, result in R after costs |
| Path | MFE, MAE in R |
| Execution | Planned price against real price |
| Behaviour | Rules followed? (yes or no, which one broken) |
| Context | Trend, volatility, hour |

Plus one picture of the chart at entry. Not more. A journal you stop filling in is worth nothing.

## Step 3: The numbers

Example: 20 trades, results in R:

+1.9, −1.1, −1.1, +1.9, −1.1, +0.2, −1.1, +1.9, −1.1, −1.1, +1.9, −1.1, +1.9, −1.1, −0.4, +1.9, −1.1, +1.9, −1.1, −1.1

| Number | Calculation | Result |
|---|---|---|
| Wins | 7 × 1.9 and 1 × 0.2 | 8 |
| Sum of wins | 13.3 + 0.2 | 13.5 R |
| Losses | 11 × 1.1 and 1 × 0.4 | 12 |
| Sum of losses | 12.1 + 0.4 | 12.5 R |
| Win rate | 8 ÷ 20 | 40 % |
| Average win | 13.5 ÷ 8 | 1.69 R |
| Average loss | 12.5 ÷ 12 | 1.04 R |
| Expectancy | (13.5 − 12.5) ÷ 20 | **+0.05 R** |
| Profit factor | 13.5 ÷ 12.5 | 1.08 |

> [!question] Practice: Profit factor
> In the app this gives a new task with new numbers each time.

## Step 4: Is +0.05 R real?

The results scatter by about 1.4 R. The uncertainty of the average over 20 trades is 1.4 ÷ √20 = **0.31 R**.

So the true average could easily be anywhere from about −0.6 to +0.7 R. **Twenty trades say nothing yet.**

> [!question] Practice: Larger than luck?
> In the app this gives a new task with new numbers each time.

With 400 trades the uncertainty would be 0.07 R. This is why you need patience, or tests on a lot of history.

## Step 5: What 20 trades **can** tell you

- **Broken rules**: 3 of 20. That is a fact, not a guess.
- **Slippage**: planned against real price, average $14 per coin. Compare with your test settings.
- **Missed trades**: the setup appeared 27 times and you took 20. Why? If you miss the winners, the test does not describe you.
- **Time**: were you there at your hours?

Behaviour can be judged early. Profit needs far more trades.

## Step 6: Split the list

Compare groups: setup, grade, long and short, hour, rules followed or broken.

| Group | Trades | Expectancy |
|---|---|---|
| Rules followed | 17 | +0.21 R |
| Rules broken | 3 | −0.85 R |

Check: (17 × 0.21 + 3 × −0.85) ÷ 20 = 0.05. Broken rules cost 2.6 R in this example.

> [!warning] Careful
> If you split one list in 20 ways, one group will look special by luck. Count your splits like tries ([[AC 6.9 The statistics you need|The statistics you need]]).

## Step 7: The monthly review

One hour, always the same day:

1. Calculate the numbers.
2. Compare with the backtest range: is the drawdown inside the worst 5 %?
3. List broken rules and missed trades.
4. Look at the best and the worst trade. Plan followed?
5. Write **one** change, or none. With a reason and a date.
6. Keep everything else the same.

One change, because with three you would not know which one worked.

## Step 8: Keep it in the app

The terminal page **JRNL** keeps the list and does the counting.

> [!example] In the app: BTC JRNL
> The *Show me* button opens the Terminal tab, runs `BTC JRNL` and outlines the part described here.
>
> **One line per trade.** Fill in entry and stop when you enter, the exit when you leave; an empty exit means the trade is still open. Setup is a short name, always spelled the same, so that trades can be grouped by it. Untick "Rules followed" whenever you broke one.

Below the form the page shows the numbers of this lesson for your closed trades: win rate, average win and loss, expectancy, profit factor, the running total with its largest fall, and the same split by setup, rules, side, weekday and hour. It says in words whether there are enough trades to tell the average from zero. Everything stays in your browser; **Save as a table** gives you a file, and SAVE keeps a copy with your other data.

**Bring in trades from a file** reads an exchange's CSV export: check that each column is matched to the right field, then add them. Fills are merged into trades, and importing the same file twice adds nothing. An imported trade has no R until you add the stop you had planned. You can also note a mistake, a feeling, and where the stop really was at the end.

**Prop firm rules** checks the journal against limits you type in from your firm's own rules: daily loss, drawdown, consistency, risk per trade and profit target. It only knows closed trades that are in the journal, so the firm's figure is the one that counts.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> The trade list can be downloaded here as a file. Use the same columns for your real trades, so the two can be compared.

> [!info] Comparing live trades with the backtest
> For the same days, run the backtest of your rules and put its trades beside yours. Three kinds of difference: trades you missed, trades you added, and trades at other prices. Each has another cure: presence, discipline, and cost settings. If the trades match and only the results are worse than before, the market may have changed, or the old result was lucky.

## Check yourself

**1. Why are 20 trades too few to judge profit?**

- A. Because 20 is an even number
- B. The uncertainty of the average is several times larger than the average itself
- C. Because costs are missing

> [!success]- Answer
> **B. The uncertainty of the average is several times larger than the average itself** 0.31 R of uncertainty against an average of 0.05 R.

**2. What can you judge after 20 trades?**

- A. Whether you followed your rules
- B. Whether the method makes money
- C. The true win rate

> [!success]- Answer
> **A. Whether you followed your rules** Behaviour is a fact you can count.

**3. Sum of wins 24 R, sum of losses 20 R. What is the profit factor?**

- A. 4
- B. 1.2
- C. 0.83

> [!success]- Answer
> **B. 1.2** 24 ÷ 20 = 1.2.

**4. Why only one change a month?**

- A. Changes cost money
- B. With several, you cannot tell which one made the difference
- C. The plan would become too long

> [!success]- Answer
> **B. With several, you cannot tell which one made the difference** One change at a time keeps cause and effect apart.

---

Up: [[Academy Index]] · Previous: [[AC 7.3 Managing open trades|Managing open trades]] · Next: [[AC 7.5 The mental side of trading|The mental side of trading]]
