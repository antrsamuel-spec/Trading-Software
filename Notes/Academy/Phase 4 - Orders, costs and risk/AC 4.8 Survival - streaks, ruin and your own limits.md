---
tags: [academy, lesson]
lesson: survival
path: required
minutes: 11
source: frontend/src/academy/lessons/p4-08-survival.lesson
---

# 4.8 Survival: streaks, ruin and your own limits

> **In plain words:** Why good traders go broke, how to calculate the danger, and the limits that prevent it.

Up: [[Academy Index]] · Previous: [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]] · Next: [[AC 4.9 The event calendar|The event calendar]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.8 · about the Robustness window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.4 Position sizing|Position sizing]], [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]] and [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]]

> [!abstract]- Words used here
> - **Expectancy**: The average result of one trade after costs.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A good method can still empty an account
2. How long losing streaks get
3. What a streak does to the account
4. The chance of ruin
5. Correlated trades are one trade
6. Write your limits before you need them
7. Check your own plan
8. Check yourself (4 questions)

## Step 1: A good method can still empty an account

A method with positive expectancy needs **many** trades to show it. You only get them if the account lives that long.

Two things kill accounts: risking too much per trade, and breaking the rules in a bad stretch.

## Step 2: How long losing streaks get

The chance that the **next** n trades all lose is (loss rate) to the power of n.

| Loss rate | 3 in a row | 5 in a row | 8 in a row |
|---|---|---|---|
| 40 % | 6.4 % | 1.0 % | 0.07 % |
| 50 % | 12.5 % | 3.1 % | 0.4 % |
| 60 % | 21.6 % | 7.8 % | 1.7 % |

That is for the next n trades only. Over hundreds of trades you get hundreds of chances. With a 60 % loss rate, a run of 8 is something to **expect** in a year.

> [!question] Practice: A losing streak
> In the app this gives a new task with new numbers each time.

## Step 3: What a streak does to the account

Each loss takes the chosen share of what is left:

| Risk per trade | After 5 losses | After 10 losses | Gain needed after 10 |
|---|---|---|---|
| 0.5 % | −2.5 % | −4.9 % | 5 % |
| 1 % | −4.9 % | −9.6 % | 11 % |
| 2 % | −9.6 % | −18.3 % | 22 % |
| 5 % | −22.6 % | −40.1 % | 67 % |
| 10 % | −41.0 % | −65.1 % | 187 % |

The last column grows much faster than the first. That is why risk per trade matters more than almost any setting.

> [!question] Practice: Getting back to the start
> In the app this gives a new task with new numbers each time.

## Step 4: The chance of ruin

A simple model: you risk the same fixed amount each time, wins and losses are equal, and you have money for N losses. With win rate w:

**edge e = 2w − 1, chance of ruin = ((1 − e) ÷ (1 + e)) to the power of N**

With a 55 % win rate, after costs (e = 0.10):

| Risk per trade | N | Chance of ruin |
|---|---|---|
| 20 % of the start | 5 | 37 % |
| 10 % | 10 | 13 % |
| 5 % | 20 | 1.8 % |
| 2 % | 50 | Below 0.01 % |

Same edge. Only the size differs.

If e is **zero or negative**, this kind of play always ends in ruin when you go on long enough. Position size cannot save a method without an edge.

> [!info] What the model leaves out
> Real trades are not equal in size, losses come in clusters, and your true win rate is unknown. All three make reality **worse** than the formula. Use it to compare sizes. It is no promise.

## Step 5: Correlated trades are one trade

Long Bitcoin, long Ether and long Solana at 1 % each feels like three small bets. In a crash, coins often fall together. Then it was **one bet of 3 %**.

Set a limit for the total risk in the same direction, for example 2 %.

## Step 6: Write your limits before you need them

| Limit | Example | What happens when it is reached |
|---|---|---|
| Risk per trade | 0.5 % | The size formula decides |
| Total open risk | 1.5 % | No new trades |
| Loss per day | 1.5 % | Stop until tomorrow |
| Loss per week | 4 % | Stop until Monday, review |
| Drawdown | 10 % | Half size |
| Drawdown | 15 % | Stop trading, back to practice |

The numbers are examples. What matters is that they are written down, and that you obey them **without thinking**.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> The daily loss limit can be tested here. It closes everything and stops until the next day.

## Step 7: Check your own plan

1. Take the worst 5 % drawdown from the Robustness window ([[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]).
2. Would it break your drawdown limit? Then your size is too big.
3. Could you really watch that happen without changing anything?

If the answer to 3 is no, cut the size again. A plan you will not follow is no plan.

## Check yourself

**1. A method loses 50 % of its trades. How likely is it that the next 5 all lose?**

- A. 50 %
- B. About 3 %
- C. 0 %

> [!success]- Answer
> **B. About 3 %** 0.5 to the power of 5 is 0.031.

**2. Two traders have the same edge. One risks 10 % per trade, the other 2 %. What differs most?**

- A. The chance of going broke
- B. The edge per trade
- C. The win rate

> [!success]- Answer
> **A. The chance of going broke** Size decides who lives long enough for the edge to show.

**3. You are long three coins that usually move together, 1 % risk each. What is your real risk?**

- A. 1 %
- B. Close to 3 %
- C. 0.33 %

> [!success]- Answer
> **B. Close to 3 %** If they fall together, all three stops are hit.

**4. Your method has no edge after costs. Which risk per trade makes it profitable?**

- A. 0.1 %
- B. 10 %
- C. None

> [!success]- Answer
> **C. None** Size changes how fast you lose. It does not create an edge.

---

Up: [[Academy Index]] · Previous: [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]] · Next: [[AC 4.9 The event calendar|The event calendar]]
