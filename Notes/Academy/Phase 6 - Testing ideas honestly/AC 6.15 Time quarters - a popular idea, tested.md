---
tags: [academy, lesson]
lesson: time-quarters
path: required
minutes: 26
source: frontend/src/academy/lessons/p6-15-time-quarters.lesson
---

# 6.15 Time quarters: a popular idea, tested

> **In plain words:** Many videos divide the day into four quarters with fixed roles. See the boxes on your chart, count four years of days, and learn why a true number can prove nothing.

Up: [[Academy Index]] · Previous: [[AC 6.14 From idea to evidence - a research routine|From idea to evidence: a research routine]] · Next: [[AC 6.16 Data as files - check it yourself|Data as files: check it yourself]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 26 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.15 · about the Chart window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.9 The statistics you need|The statistics you need]] and [[AC 6.14 From idea to evidence - a research routine|From idea to evidence: a research routine]]

## What you will learn

1. The idea
2. A true number that sounds like proof
3. The missing question
4. Is anything left?
5. Count it yourself
6. A recipe for every rule about time
7. Move the clock
8. Questions to check yourself
9. In short
10. Check yourself (4 questions)

## Step 1: The idea

Often called *quarterly theory*: the day has four quarters of six hours, each of them four quarters of 90 minutes, and every quarter has a role. The first one builds a range, the second one fakes a move, the third makes the real one, and the fourth goes on or turns back.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Bitcoin, with the indicator Time quarters) and outlines the part described here.
>
> Bitcoin on 15-minute candles with the indicator Time quarters. The boxes below the candles are the day, its quarters, and the quarters of those.

The indicator only draws the time. It does not say that the roles are true. That is your job in this lesson, and it takes one good question.

## Step 2: A true number that sounds like proof

> "One day in three makes its low in the first quarter. So buy the low of Q1."

The first sentence is correct. We counted: from 26 December 2022 to 24 December 2026, Bitcoin had 1,459 complete days (00:00 to 24:00 UTC). In **33 %** of them the low of the day fell into the first six hours.

Before you believe the second sentence, ask what is missing.

## Step 3: The missing question

**How often would it happen without any rule?**

So we need a market without rules. We took the same 1,459 days, and for every half hour a coin decided whether it went up or down. The size of the movement at each time of day stays the same. Every pattern in the direction is gone.

![[fig-day-quarters.svg]]
*Figure: The real days next to the same days made of coin tosses.*

| The low of the day falls into | Bitcoin | Coin tosses |
|---|---|---|
| Q1, 00:00 to 06:00 UTC | 33.1 % | 29.5 % |
| Q2, 06:00 to 12:00 | 11.0 % | 11.6 % |
| Q3, 12:00 to 18:00 | 28.2 % | 26.3 % |
| Q4, 18:00 to 24:00 | 27.6 % | 32.6 % |

The coin makes nearly the same table. The famous "one in three" is there without any theory.

> [!info] Why do lows like the beginning and the end?
> To be the low of the day, a moment in the middle must lie below everything before it **and** below everything after it. The first and the last hours have to beat only one side. For a coin toss with even steps, the first and the last quarter each get a third of all lows, the two in the middle a sixth. This is known as the *arcsine law*.
>
> In real days, the third quarter gets more than a sixth, because trading in New York starts then and the price moves more.

## Step 4: Is anything left?

Yes, a little. In the last quarter, Bitcoin had 27.6 % of its lows, the coins 32.6 %. With 1,459 days, chance alone makes such a share wobble by about 1.2 points. Five points are more than that. The same small gap is there in both halves of the period, and in Ether.

So late in the day, moves seem to go on a little less often than coin tosses would. Now the honest part:

1. **Can you see it in time?** That Q1 held the low is known at midnight, not at 06:00.
2. **Does it pay?** Five days in a hundred, before costs ([[AC 4.2 Trading costs|Trading costs]]).
3. **How many things did we look at?** Four quarters, lows and highs, two coins. Among sixteen numbers, one or two always stand out ([[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]).

A difference that is real can still be useless. It is a place to start a test, not a trade.

## Step 5: Count it yourself

> [!example] Exercise: Where does the low of a coin-toss day fall?
> Write `low_quarter(steps)`. `steps` is an array with one row per day and 48 half-hour changes in each row. Every day starts at price 0. Return for each day the number of the quarter (0, 1, 2 or 3) with the lowest price. If the price never falls below its start, the low is the start itself: quarter 0. Then write `shares(quarters)`: a list with the percentage of days in each of the four quarters.
>
> Start from:
> ```python
> import numpy as np
>
> def low_quarter(steps):
>     steps = np.asarray(steps, dtype=float)
>     path = np.cumsum(steps, axis=1)      # price after each half hour
>     raise NotImplementedError("Replace this line with your code")
>
> def shares(quarters):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def low_quarter(steps):
>     steps = np.asarray(steps, dtype=float)
>     start = np.zeros((len(steps), 1))    # the opening price counts too
>     path = np.concatenate([start, np.cumsum(steps, axis=1)], axis=1)
>     k = path.argmin(axis=1)              # 0 = the start, 1 = after the first half hour ...
>     return np.maximum(k - 1, 0) // 12
>
> def shares(quarters):
>     quarters = np.asarray(quarters)
>     return [100 * float(np.mean(quarters == q)) for q in range(4)]
> ```

Change the steps so that hours 24 to 36 are twice as large, and watch the third quarter grow. No rule was added, only noise.

## Step 6: A recipe for every rule about time

1. **Write the rule so that a computer can decide it.** "Q2 fakes a move": by how much, seen from where, until when?
2. **Choose the number you will look at** before you see it.
3. **Build the version without the rule**: coin tosses, or the same rule with its clock shifted by a few hours. If "buy at 09:30" works as well at 11:10, the clock had nothing to do with it.
4. **Compare**, and write down how many rules you tried.
5. **Test the winner on days it has never seen** ([[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]).

> [!question] Practice: How many look good by luck?
> In the app this gives a new task with new numbers each time.

## Step 7: Move the clock

The strongest test of a rule about time is to move its clock. A rule that is really about the four quarters of the UTC day should weaken when the day is cut at 03:00 or 05:00 instead.

> [!example] Exercise: Cut the day somewhere else
> Write `low_share(prices, start, hours=6)`. `prices` is a list of hourly prices, beginning at midnight. Days are 24 values long and begin at index `start`. Return the share, in percent, of complete days whose lowest price lies in their first `hours` values.
>
> Start from:
> ```python
> def low_share(prices, start, hours=6):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def low_share(prices, start, hours=6):
>     days = [prices[i:i + 24] for i in range(start, len(prices) - 23, 24)]
>     return 100 * sum(1 for d in days if d.index(min(d)) < hours) / len(days)
> ```

A rule made of real structure moves slowly when you shift the clock; a rule made of luck jumps around.

## Step 8: Questions to check yourself

1. Why should the control keep the size of each half hour?
2. Your rule works at 00:00 but not at 01:00. Good or bad?
3. Sixteen numbers, one stands out. What do you do?

> [!info] Answers
> 1. So that only the direction is taken away, and not the rhythm of the day.
> 2. Bad: the market does not know your clock so exactly.
> 3. Treat it as a question and test it on new days.

## Step 9: In short

- A true share means nothing without the share chance gives.
- Coin-toss days put a third of all lows in the first quarter.
- Shift the clock; a rule about time should survive small shifts.

## Check yourself

**1. "One day in three makes its low in the first six hours." What do you need before this means anything?**

- A. A faster internet connection
- B. The share that chance alone would give
- C. More videos about it

> [!success]- Answer
> **B. The share that chance alone would give** Coin tosses with the same rhythm give 29 %. The number needs that neighbour.

**2. Why do the coin-toss days keep the size of each half hour's movement?**

- A. So that the only thing missing is a pattern in the direction
- B. Because coins are heavy
- C. To make the test easier to win

> [!success]- Answer
> **A. So that the only thing missing is a pattern in the direction** Then every difference that remains must come from the direction.

**3. The quarter with the real difference has five points fewer lows than chance. What follows for trading?**

- A. Buy every day at 18:00
- B. The theory with its roles is proven
- C. A question for a new test, with rules, costs and new days

> [!success]- Answer
> **C. A question for a new test, with rules, costs and new days** It is small, it was found by looking, and it says nothing about the roles.

**4. You shift "buy at the start of Q3" by 80 minutes, and the result is the same. What did you learn?**

- A. The rule is robust, trade it
- B. The exact time does not matter, so the quarter explains nothing
- C. The data are wrong

> [!success]- Answer
> **B. The exact time does not matter, so the quarter explains nothing** A rule about the clock must fail when the clock is wrong.

---

Up: [[Academy Index]] · Previous: [[AC 6.14 From idea to evidence - a research routine|From idea to evidence: a research routine]] · Next: [[AC 6.16 Data as files - check it yourself|Data as files: check it yourself]]
