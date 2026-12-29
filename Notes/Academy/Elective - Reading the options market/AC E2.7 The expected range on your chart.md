---
tags: [academy, lesson]
lesson: expected-range
path: optional
minutes: 24
source: frontend/src/academy/lessons/e1-7-expected-range.lesson
---

# E2.7 The expected range on your chart

> **In plain words:** Turn the volatility of options into a range for one day, see how often Bitcoin really stayed inside, and use it for sizes, not for signals.

Up: [[Academy Index]] · Previous: [[AC E2.6 The state of the market, and what could change it|The state of the market, and what could change it]] · Next: [[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.7 · about the Chart window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.12 Options in the terminal|Options in the terminal]] and [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Expectancy**: The average result of one trade after costs.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.
> - **Expiry**: The moment at which an option ends.

## What you will learn

1. Options know a size for today
2. On the chart
3. How often does it hold?
4. What it is good for
5. Does the level matter?
6. Questions to check yourself
7. In short
8. Check yourself (4 questions)

## Step 1: Options know a size for today

Bollinger Bands and ATR measure how much the price *has* moved ([[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]). Options say how much people expect it to *move*. Deribit sums this up in a volatility index for Bitcoin and one for Ether: the expected movement of the next 30 days, written as percent a year.

For one day, divide by the square root of 365, which is 19.1:

> The index stands at 57. 57 ÷ 19.1 = **3.0 %**. One usual move for a day is about 3 %.

> [!question] Practice: From a year to one day
> In the app this gives a new task with new numbers each time.

Why the root and not 365 itself? Up and down days partly cancel, so movement grows more slowly than time ([[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]]).

## Step 2: On the chart

![[fig-usual-move.svg]]
*Figure: The opening price of the day, one usual move and two.*

The indicator **Expected range** draws this for every day, around the opening price at midnight UTC.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Bitcoin, with the indicator Expected range) and outlines the part described here.
>
> Bitcoin on 1-hour candles with the indicator switched on. The line of numbers says how many days closed inside. Remove it again under Indicators if you like.

The size of a day's box uses the value that was known **before the day began**. So no box knows its own day, and you may count honestly.

## Step 3: How often does it hold?

If moves followed a bell curve, 68 of 100 days would close inside one usual move and 95 inside two. Counted for the 1,000 days up to 24 December 2026:

| Days that … | Bitcoin | Ether | Bell curve |
|---|---|---|---|
| closed inside one usual move | 78 % | 77 % | 68 % |
| closed inside two | 95 % | 94 % | 95 % |
| never left one, not even for a minute | 53 % | 50 % | |

Three things to take from this:

1. **Most days are calmer than options expect.** Whoever buys options pays for safety, and that costs extra ([[AC 2.12 Options in the terminal|Options in the terminal]]).
2. **Wild days are not rarer.** Although quiet days are more frequent, about one day in twenty still closes beyond two moves. Calm on average, rough at the edges.
3. **Touching is not closing.** On nearly half of all days the price was outside the inner box at some time, but only 22 % closed there.

## Step 4: What it is good for

- **Is my target realistic today?** With a usual move of 2.5 %, a target 5 % away asks for two moves. About one day in twenty *closes* that far away, and that counts both directions.
- **Is my stop inside the noise?** A stop 0.3 % away on a day with a usual move of 3 % is hit by nothing in particular ([[AC 4.3 Stops, targets and R|Stops, targets and R]]).
- **Is today unusual?** "It rose 4 %" says little. "It rose 1.6 usual moves" can be compared with any other day and any other coin.

> [!warning] Careful
> "Sell at the upper edge, it holds in 78 % of days" is a trap. In the other 22 % the price runs on, and those losses are larger than the many small gains. A share of right days is not a profit ([[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]]).

> [!info] What is hidden in "usual"
> A usual move is one standard deviation of the day's log return, taken from a 30-day expectation. If a big date lies ahead, the market expects much for that day and little for the others, but the index spreads it evenly. On the day itself the box is then too small, on the quiet days before it too large. The option chain (`OMON`) shows the expected move for each expiry and is more exact here.

## Step 5: Does the level matter?

Perhaps the expected range is better in calm times than in wild ones. From 2022 to 2026, the days were split into three thirds by the level of the index:

| Third of days | Index, Bitcoin | Closed inside one move | Inside two |
|---|---|---|---|
| Calm | 32 to 46 | 80 % | 94 % |
| Middle | 47 to 58 | 79 % | 95 % |
| Wild | 58 to 132 | 81 % | 96 % |

For Ether: 80, 78 and 75 % inside one move, and 94 to 95 % inside two. The range scales with the index and stays about as trustworthy at every level. That is what makes "usual moves" a fair ruler across years.

One thing does shift it: **the change** of the index. After it rose by 3 points or more in a day, the next day closed beyond one move in 27 % of cases (all days 20 %). See [[AC E2.6 The state of the market, and what could change it|The state of the market, and what could change it]].

> [!example] Exercise: Count it on your own days
> Write `inside(days, k)`. Each day is `(open, close, index)`, the index being the value before the day began. One usual move is `open × index / 100 / sqrt(365)`. Return the share, in percent, of days that closed within `k` usual moves of their open. An empty list gives `None`.
>
> Start from:
> ```python
> def inside(days, k=1):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def inside(days, k=1):
>     if not days:
>         return None
>     hit = sum(1 for o, c, v in days if abs(c - o) <= k * o * v / 100 / 365 ** 0.5)
>     return hit / len(days) * 100
> ```

## Step 6: Questions to check yourself

1. The index is 40 and Bitcoin moved 4.2 % today. How many usual moves?
2. Why is "it stayed inside 80 % of the days" not a reason to sell the edges?
3. When would you expect the box to be too small?

> [!info] Answers
> 1. 40 / 19.1 = 2.09 % per move; 4.2 / 2.09 = **2.0** moves.
> 2. The 20 % outside can lose more than the 80 % win; only the sum of sizes tells.
> 3. On the day of a large known date, and the day after a jump of the index.

## Step 7: In short

- Index ÷ 19.1 = one usual move for a day, in percent.
- The share of days inside stayed near 80 % at calm and wild levels.
- A jump of the index is a warning that tomorrow may exceed it.

## Check yourself

**1. The volatility index stands at 76. How large is one usual move for a day?**

- A. 76 %
- B. 0.2 %
- C. About 4 %

> [!success]- Answer
> **C. About 4 %** 76 ÷ 19.1 = 3.98.

**2. Why does the box of a day use the value from before that day?**

- A. So that it contains nothing that was not known when the day began
- B. The index is not published on weekends
- C. It is easier to calculate

> [!success]- Answer
> **A. So that it contains nothing that was not known when the day began** Otherwise a wild day would widen its own box and look normal.

**3. 78 % of days closed inside one usual move. What does that mean for selling at the edge?**

- A. It wins in the long run
- B. Nothing yet: the size of the losses on the other days decides
- C. It loses for certain

> [!success]- Answer
> **B. Nothing yet: the size of the losses on the other days decides** Many small wins can be eaten by a few large losses.

**4. Bitcoin moved 6 % on a day with a usual move of 2 %. How would you write it down?**

- A. Three percent too much
- B. A normal day
- C. Three usual moves, which is rare

> [!success]- Answer
> **C. Three usual moves, which is rare** Dividing by the usual move makes days comparable.

---

Up: [[Academy Index]] · Previous: [[AC E2.6 The state of the market, and what could change it|The state of the market, and what could change it]] · Next: [[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]]
