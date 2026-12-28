---
tags: [academy, lesson]
lesson: yield-curve
path: optional
minutes: 24
source: frontend/src/academy/lessons/e2-3-yield-curve.lesson
---

# E3.3 The yield curve in two and three dimensions

> **In plain words:** Compare today's curve with earlier ones, tell the four ways it can move, and read years of curves as one landscape.

Up: [[Academy Index]] · Previous: [[AC E3.2 What inflation is made of|What inflation is made of]] · Next: [[AC E3.4 What is left after inflation|What is left after inflation]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E3.3 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.11 The world economy on one screen|The world economy on one screen]]

> [!abstract]- Words used here
> - **Key rate**: The interest rate that a central bank sets.
> - **Yield**: What a loan to a government pays per year, in percent.
> - **Priced in**: Already contained in the price, because many expect it.

## What you will learn

1. Compare, do not just look
2. Four ways to move
3. Every gap has its own history
4. The landscape
5. Two areas
6. Name the move
7. Inverted: what it has meant
8. Questions to check yourself
9. In short
10. Check yourself (4 questions)

## Step 1: Compare, do not just look

[[AC 2.11 The world economy on one screen|The world economy on one screen]] explains what a yield curve is. A single curve says little, though. What matters is how it moved, and which end did it.

> [!example] In the app: GC US
> The *Show me* button opens the Terminal tab, runs `GC US` and outlines the part described here.
>
> Today's curve with earlier ones. The buttons above switch on the curves of a week, a month, three months and a year ago; the bars below show the change of every length.

> On 24 December 2026 two years paid 4.85 % and ten years 5.04 %. A year before it was 3.47 % and 4.15 %. Both rose, the short end by 1.38, the long end by 0.89. The gap shrank from 0.68 to **0.19**.

> [!question] Practice: What did the curve do?
> In the app this gives a new task with new numbers each time.

## Step 2: Four ways to move

The gap between long and short can grow or shrink, while yields rise or fall. Each combination has its usual story:

| The gap | Yields | Which end moved more | The usual story |
|---|---|---|---|
| grows | fall | The short end fell | Rate cuts are expected, often with worries about the economy |
| grows | rise | The long end rose | Lenders fear inflation, or large government debts |
| shrinks | rise | The short end rose | Rate rises are expected |
| shrinks | fall | The long end fell | Weak growth is expected, money looks for safety |

The example above is the third line: the Fed had raised its rate twice since September, and buyers expected more.

> [!info] What traders call them
> A growing gap is a *steepening*, a shrinking one a *flattening*. *Bull* stands for falling yields, because the prices of existing bonds then rise; *bear* for rising ones. So the third line is a "bear flattening". The words sound grand, but they only say which end moved and where to.

The short end follows the central bank. The long end follows what people think of the next ten years: inflation, growth, and how much the government borrows.

## Step 3: Every gap has its own history

The table lists fourteen lengths and six gaps, each with its change over five periods and its place between the low and the high of a year.

> [!example] In the app: GC US
> The *Show me* button opens the Terminal tab, runs `GC US` and outlines the part described here.
>
> Click any line of the table, and this chart shows its past. Arrows mark the days on which the Fed changed its key rate.

Look at what happens **before** the arrows. We counted the 19 days from 2022 to 2026 on which the Fed changed its rate:

| The two-year yield moved the same way as the step … | |
|---|---|
| over the six weeks before | 13 of 19 times |
| on the day itself | 7 of 19 times |

The market trades what it expects. The day itself brings only the surprise, and that can point the other way.

## Step 4: The landscape

> [!example] In the app: GC US 3D
> The *Show me* button opens the Terminal tab, runs `GC US 3D` and outlines the part described here.
>
> Two years of curves. From left to right the length of the loan, from the back to the front the days. The front edge is the newest curve.

How to read it:

1. **The front edge** is today. Follow it from left to right.
2. **Look along one length** from back to front: that is the history of this yield.
3. **A fold** that runs across all lengths is a day on which everything moved at once: a report, a decision, a shock.

The button *Six years in 3D* shows how flat the land was in 2021, how the short end rose like a cliff in 2022, and how for a long time it stood higher than the long end.

## Step 5: Two areas

`GC BOTH` draws the United States and the euro area side by side. When US yields rise and European ones stay, money finds more interest in dollars, and the dollar tends to gain ([[AC E3.6 Which currency is moving|Which currency is moving?]]).

The European curve comes from a slow server of the central bank. The app keeps it after the first time.

## Step 6: Name the move

The four moves can be decided by a rule, so no story has to be chosen first:

> [!example] Exercise: Which of the four moves?
> Write `move(short_before, long_before, short_now, long_now)` in percent. Return a tuple of two words. The first is `"steeper"` if the gap long minus short grew, `"flatter"` if it shrank, `"same"` otherwise. The second is `"up"` if the average of both yields rose, `"down"` if it fell, `"level"` otherwise. Compare with a tolerance of 0.001.
>
> Start from:
> ```python
> def move(short_before, long_before, short_now, long_now):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def move(short_before, long_before, short_now, long_now):
>     gap = (long_now - short_now) - (long_before - short_before)
>     level = (long_now + short_now) / 2 - (long_before + short_before) / 2
>     word = lambda x, up, down, same: up if x > 0.001 else down if x < -0.001 else same
>     return word(gap, "steeper", "flatter", "same"), word(level, "up", "down", "level")
> ```

## Step 7: Inverted: what it has meant

A curve on which two years pay **more** than ten is called inverted. The gap was below zero for more than two years from 2022 to 2024, the longest such stretch in decades. Before most US recessions of the last fifty years the curve had inverted, often a year or more ahead. That is a handful of cases, with very different waiting times, and not every inversion was followed by a recession. It is worth knowing; it is no timing tool.

## Step 8: Questions to check yourself

1. Two years fall by 0.8, ten years by 0.2. Which move?
2. The Fed raised its rate and two-year yields **fell** on the day. What does that suggest?
3. Why is "the curve inverted, so sell" a weak rule?

> [!info] Answers
> 1. The gap grows and yields fall: cuts are expected.
> 2. The step was smaller, or the words about the future softer, than what had been priced in.
> 3. Few cases, long and uneven delays, and prices often rose meanwhile.

## Step 9: In short

- Which end moved tells the usual story.
- Short yields follow the central bank, long ones the outlook.
- Days of decisions bring only the surprise.

## Check yourself

**1. Two-year yields rise by 0.6, ten-year yields by 0.2. What happened to the gap "10 years minus 2 years"?**

- A. It grew by 0.4
- B. It shrank by 0.4
- C. It stayed the same

> [!success]- Answer
> **B. It shrank by 0.4** The short end rose more, so the difference became smaller.

**2. Yields rise, and the long end rises most. Which story fits best?**

- A. Rate cuts are close
- B. Investors look for safety
- C. Lenders want more for the risk of inflation or of large debts

> [!success]- Answer
> **C. Lenders want more for the risk of inflation or of large debts** The central bank steers the short end. The long end has its own worries.

**3. Two-year yields rose for six weeks and hardly moved on the day the Fed raised its rate. Why?**

- A. The step had been expected and was already in the price
- B. The Fed made a mistake
- C. Two-year yields have nothing to do with the Fed

> [!success]- Answer
> **A. The step had been expected and was already in the price** Prices move with expectations. The day itself brings only the surprise.

**4. In the landscape, a fold runs across all lengths at one date. What was it?**

- A. An error of the picture
- B. A day on which short and long yields moved together
- C. The end of a year

> [!success]- Answer
> **B. A day on which short and long yields moved together** A length that moves alone makes a dent, not a fold.

---

Up: [[Academy Index]] · Previous: [[AC E3.2 What inflation is made of|What inflation is made of]] · Next: [[AC E3.4 What is left after inflation|What is left after inflation]]
