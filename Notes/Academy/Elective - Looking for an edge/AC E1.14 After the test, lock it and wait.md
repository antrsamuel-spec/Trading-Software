---
tags: [academy, lesson]
lesson: edge-forward
path: optional
minutes: 40
source: frontend/src/academy/lessons/e4-14-forward.lesson
---

# E1.14 After the test, lock it and wait

> **In plain words:** "A test chosen after looking at the results flatters itself. How to lock a rule, count only what came after, how long to wait, what happened to the best ideas of 2022 to 2025 in 2026, and a journal for your own trades."

Up: [[Academy Index]] · Previous: [[AC E1.13 Fear, greed and attention|Fear, greed and attention]] · Next: [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 40 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.14 · about the Research window and Terminal tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A good result is a starting line
2. What happened to the best ideas
3. What a lock fixes
4. What a check counts
5. How long to wait
6. Decide beforehand when to stop
7. The test of yourself
8. Questions to check yourself
9. In short
10. Check yourself (4 questions)

## Step 1: A good result is a starting line

You tried several conditions and one looked good. You kept that one **because** it looked good. Some of its result is the rule, and some is the luck that made you choose it. From the test alone you cannot tell how much is which.

There is one way to find out that nobody can talk themselves out of: **fix the rule today, and look only at what happens from today on.** No past data can have helped to choose it, because it did not exist yet.

## Step 2: What happened to the best ideas

We did this with the app's own list of ideas. Ten coins together, candles from 2022 to the end of 2025, the ten ideas with the largest |z|, each locked in the direction found. Then 2026 to 25 December, and nothing else. The question was written down before any result was looked at.

![[fig-locked-after.svg]]
*Figure: The ten strongest ideas on daily candles, held 5 days: their advantage up to 2025, and in 2026.*

| | Daily candles, held 5 days | 4-hour candles, held 1 day |
|---|---|---|
| Ideas judged | 81 | 87 |
| Beat chance on their own, up to 2025 | 4 | 13 |
| Of the 10 strongest: kept their direction in 2026 | 7 | 4 |
| Earned their costs in 2026 | 5 | 3 |
| Average advantage per case, up to 2025 | +2.33 % | +0.62 % |
| The same ideas in 2026 | +0.57 % | +0.07 % |

On daily candles about a quarter of the advantage was left, on 4-hour candles about a tenth. Some ideas held, several turned round. "Closes at the very top of a wide candle", the strongest of all on 4-hour candles with z = 3.15, did **worse** than any moment in 2026.

This is not bad luck in one year. It is what choosing the best of many does: the chosen ones are those where luck helped, and luck does not repeat.

## Step 3: What a lock fixes

| Fixed | Why |
|---|---|
| The condition and its settings | Changing a number later is a new rule |
| The markets and the candles | Dropping the coin that failed improves any result |
| The holding time | It is part of the idea |
| The direction | A rule that may be read both ways is always right |
| The day | Only candles that close after it count |

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **Set up the condition** in the laboratory as usual and run it.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **Then lock it.** Under "Every case" in the result is the button **Lock this test**. The rule appears in a list above the results, with what it showed on that day. **Check now** counts the new cases.

The list is kept in this browser only, at most 20 tests. SAVE puts it into your backup file.

## Step 4: What a check counts

Only cases decided on candles that closed after you locked. Each is compared with **any moment of that same later time**, not of the years before. If the whole market rose after the lock, a buying rule is not praised for it.

The page then says one of four things:

| It says | Meaning |
|---|---|
| Too few new cases | Fewer than 8: an average of so few means nothing |
| Holding up so far | Your way, by more than the cases scatter |
| Your way, not yet certain | Your way, but no difference at all is still inside the range |
| Against it so far | No better than any moment in your direction |

## Step 5: How long to wait

The average of a few cases jumps around. It becomes steadier with the square root of their number. A difference stands clearly above zero when it is about twice its uncertainty:

$$ n \approx \left(\frac{2 \times \text{scatter}}{\text{advantage}}\right)^2 $$

With a scatter of 4 % per case and an advantage of 0.5 %, that is (8 / 0.5)² = **256 cases**. A rule that is true ten times a year would need a quarter of a century. A rule that is true every week needs five years.

> [!question] Practice: How long to wait?
> In the app this gives a new task with new numbers each time.

So choose rules that are true often, test several markets together, and accept that for rare conditions there may never be a clear answer.

## Step 6: Decide beforehand when to stop

Write down on the day of the lock, for example: "After 60 cases I drop it if less than half of the tested advantage is left." A limit chosen after the losses is chosen by the mood of the day.

## Step 7: The test of yourself

A locked test shows what the **rule** did. It does not show what **you** did: whether you took every case, at which price, and whether you moved the stop. For that there is the journal.

> [!example] In the app: BTC JRNL
> The *Show me* button opens the Terminal tab, runs `BTC JRNL` and outlines the part described here.
>
> **One line per trade.** Market, side, entry, stop, and later the exit. The result is shown in R, multiples of what you risked, after your costs.

If the locked test holds up and your journal does not, the gap is in the execution. If both fail, it is the rule.

> [!example] Exercise: Count only what came after
> Write `after_lock(cases, lock, way)`. `cases` is a list of `(day, move, usual)`: the day the case was decided, the move that followed, and the move after any moment of that time, both in percent. `way` is 1 for buying and -1 for selling. Count only days **after** `lock`. Return the number of such cases and their average advantage `way * (move - usual)`, or `(0, None)` when there are none.
>
> Start from:
> ```python
> def after_lock(cases, lock, way):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def after_lock(cases, lock, way):
>     gains = [way * (move - usual) for day, move, usual in cases if day > lock]
>     if not gains:
>         return 0, None
>     return len(gains), sum(gains) / len(gains)
> ```

> [!warning] Careful
> Locking the same idea again with a fresh date after a bad stretch starts the count anew and hides it. So does locking twenty rules and remembering the two that held: count them all.

## Step 8: Questions to check yourself

1. Why compare the new cases with any moment since the lock, and not with any moment of the whole history?
2. Scatter 3 %, advantage 0.3 % per case. About how many cases until the average is clear?
3. You locked 20 rules. A year later, one is "holding up". What do you conclude?

> [!info] Answers
> 1. Because the market as a whole may have risen or fallen since. A buying rule in a rising market looks good without telling anything.
> 2. (6 / 0.3)² = **400**.
> 3. Little. With 20 rules and no edge in any of them, one looking good is to be expected. Lock that one again and count from new.

## Step 9: In short

- Choosing the best result also chooses the most luck.
- A lock fixes condition, markets, holding time, direction and day.
- Only later candles count, against any moment of the same later time.
- Small advantages need hundreds of cases.
- In our run the ten strongest ideas kept a quarter of their advantage at best.

## Check yourself

**1. Why is a locked test better than the unseen part of a backtest?**

- A. The future could not have been looked at while the rule was chosen
- B. It uses more data
- C. It ignores costs

> [!success]- Answer
> **A. The future could not have been looked at while the rule was chosen** An unseen part is only unseen until you have looked at it once.

**2. A rule fails. You change one number and lock it again. What is it?**

- A. A new rule, counting from today
- B. The same rule, improved
- C. Still covered by the old cases

> [!success]- Answer
> **A. A new rule, counting from today** Every change starts the clock again.

**3. Our ten strongest daily ideas averaged +2.33 % up to 2025. What did they average in 2026?**

- A. +2.33 %
- B. About −2 %
- C. +0.57 %

> [!success]- Answer
> **C. +0.57 %** Most of what had made them the strongest did not repeat.

**4. After 4 new cases the average is very good. What does it say?**

- A. Nearly nothing yet
- B. The rule works
- C. Raise the stake

> [!success]- Answer
> **A. Nearly nothing yet** The app needs at least 8 cases to say anything, and usually far more are needed.

---

Up: [[Academy Index]] · Previous: [[AC E1.13 Fear, greed and attention|Fear, greed and attention]] · Next: [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]
