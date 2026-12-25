---
tags: [academy, lesson]
lesson: us-figures
path: optional
minutes: 11
source: frontend/src/academy/lessons/e2-1-us-figures.lesson
---

# E2.1 Reading a US figure: new, usual, unusual

> **In plain words:** Put one number next to four others, see at once whether it is unusual, and know which figure answers which question.

Up: [[Academy Index]] · Previous: [[AC E1.7 The expected range on your chart|The expected range on your chart]] · Next: [[AC E2.2 What inflation is made of|What inflation is made of]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.1 · about the Terminal tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.11 The world economy on one screen|The world economy on one screen]]

> [!abstract]- Words used here
> - **Percentage point**: The difference between two percentages: from 3 % to 4 % is one point.
> - **Core inflation**: Inflation without food and energy.

## What you will learn

1. A number alone says nothing
2. How unusual?
3. Over a year, over a month
4. Which figure answers which question
5. Corrections
6. Check yourself (4 questions)

## Step 1: A number alone says nothing

"Inflation is 3.7 %." Is that much? Is it getting better? A figure starts to speak when others stand next to it. `ECST` puts four of them into one line.

> [!example] In the app: ECST CPI
> The *Show me* button opens the Terminal tab, runs `ECST CPI` and outlines the part described here.
>
> Ten US figures, each with its past. Click a line, and its history appears below the table.

| Compared with … | It answers | Consumer prices, 24 December 2026 |
|---|---|---|
| the figure **before** | Which way does it go? | 3.7 % after 3.7 % |
| **a year ago** | What is the longer trend? | 2.7 % |
| the **average of 5 years** | Is this high for this figure? | 4.4 % |
| the **low and high of 5 years** | Has it been here before? | from 2.3 to 9.1 % |

Four comparisons, four different answers: unchanged, higher than a year ago, below its average, far from its extremes. All are true. A headline picks one.

## Step 2: How unusual?

The column **Unusual?** turns this into one number that works for every figure:

> (newest figure − average) ÷ usual swing. The average is 2.0 %, the usual swing 0.5 points, the new figure 3.2 %. (3.2 − 2.0) ÷ 0.5 = **+2.4**.

| Value | Meaning |
|---|---|
| between −1 and +1 | ordinary |
| beyond ±2 | rare: about one time in twenty |
| beyond ±3 | very rare, or something new has begun |

> [!question] Practice: How unusual is it?
> In the app this gives a new task with new numbers each time.

> [!warning] Careful
> The past five years contain the inflation of 2022. That lifts the average and widens the swing. A figure can be "ordinary" compared with a wild time.

## Step 3: Over a year, over a month

The yearly figure moves for two reasons: what happened this month, and what drops out from a year ago.

> Prices rose by 0.3 % in each of eleven months and by 0.8 % in one: about 4.1 % together. Next year in that month, the 0.8 drops out. If prices again rise by 0.3, the yearly figure falls to about 3.6 %, although **nothing got calmer**.

This is called the *base effect*. The remedy: look at the monthly changes too.

> [!question] Practice: From a month to a year
> In the app this gives a new task with new numbers each time.

## Step 4: Which figure answers which question

| Question | Figure | Note |
|---|---|---|
| Do prices rise faster? | Consumer prices, and their core | Core leaves out food and energy ([[AC E2.2 What inflation is made of\|What inflation is made of]]) |
| What does the central bank look at? | Prices of private spending (PCE) | The Fed's own goal of 2 % is meant for this one |
| Is more to come? | Producer prices | What companies pay each other |
| Do people have work? | New jobs, unemployment | Jobs are revised twice |
| Can people spend? | Hourly pay | If it rises less than prices, buying power falls |
| Does the economy grow? | Growth, annual pace | One quarter, written as if it lasted a year |

## Step 5: Corrections

First numbers are estimates. The jobs figure is corrected in the two months after it appears, growth twice in the following months. A change of 50,000 jobs is about as large as an ordinary correction.

> [!example] In the app: ECST JOBS
> The *Show me* button opens the Terminal tab, runs `ECST JOBS` and outlines the part described here.
>
> The last twelve figures with the one before each. The app shows the newest version, not what was first reported.

So never build a story on one month. Three months in the same direction are a trend, one is a dot.

## Check yourself

**1. A figure is 0.4 usual swings above its average. How do you read it?**

- A. As an alarm
- B. As ordinary
- C. As a mistake in the data

> [!success]- Answer
> **B. As ordinary** Within one swing of the average, nothing special is happening.

**2. Yearly inflation falls from 4.1 to 3.6 %, while prices rose by the same 0.3 % as in most months. What happened?**

- A. Prices fell
- B. The office changed its method
- C. A month with a large rise dropped out of the twelve

> [!success]- Answer
> **C. A month with a large rise dropped out of the twelve** That is the base effect. The present did not get calmer.

**3. For which measure of prices is the Fed's goal of 2 % meant?**

- A. Prices of private spending (PCE)
- B. Producer prices
- C. Hourly pay

> [!success]- Answer
> **A. Prices of private spending (PCE)** Consumer prices make the headlines, but the goal is written for the other one.

**4. Growth is given as 4 % at an annual pace. How much did the economy grow in that quarter?**

- A. 4 %
- B. About 1 %
- C. 16 %

> [!success]- Answer
> **B. About 1 %** The pace says what a whole year like this quarter would bring.

---

Up: [[Academy Index]] · Previous: [[AC E1.7 The expected range on your chart|The expected range on your chart]] · Next: [[AC E2.2 What inflation is made of|What inflation is made of]]
