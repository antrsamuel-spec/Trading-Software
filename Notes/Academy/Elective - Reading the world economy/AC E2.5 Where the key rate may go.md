---
tags: [academy, lesson]
lesson: rate-path
path: optional
minutes: 13
source: frontend/src/academy/lessons/e2-5-rate-path.lesson
---

# E2.5 Where the key rate may go

> **In plain words:** Read expected rate steps out of short government loans, turn them into chances, and check how wrong the same method was before.

Up: [[Academy Index]] · Previous: [[AC E2.4 What is left after inflation|What is left after inflation]] · Next: [[AC E2.6 Which currency is moving|Which currency is moving?]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.5 · about the Terminal tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E2.3 The yield curve in two and three dimensions|The yield curve in two and three dimensions]]

> [!abstract]- Words used here
> - **Key rate**: The interest rate that a central bank sets.
> - **Yield**: What a loan to a government pays per year, in percent.

## What you will learn

1. The answer is hidden in short loans
2. The page
3. How good is such an estimate?
4. Why it matters for prices
5. Check yourself (4 questions)

## Step 1: The answer is hidden in short loans

Nobody knows the next steps of the central bank. But people bet on them every day, with real money, when they lend to the government for some months. Their expectations can be read from the yields.

A loan of six months pays about what the key rate will be **on average** over these six months. So two loans together tell you about the time in between.

![[fig-rate-steps.svg]]
*Figure: Two known numbers, and the third follows.*

> Three months pay 4.46 %, six months 4.66 %. The second three months alone must pay 2 × 4.66 − 4.46 = **4.86 %**. Lenders expect higher rates later.

> [!question] Practice: What do the later months pay?
> In the app this gives a new task with new numbers each time.

## Step 2: The page

`WIRP` does this for every coming decision of the Fed.

> [!example] In the app: WIRP
> The *Show me* button opens the Terminal tab, runs `WIRP` and outlines the part described here.
>
> One line per decision: the expected rate after it, the difference to today, and the change at this one meeting.

The Fed usually moves in steps of 0.25. So a part of a step is a chance:

> For 27 January 2027 the page said +0.18. 0.18 ÷ 0.25 = 0.72: about **72 %** for a rise, if "no change" and "+0.25" are the only two possibilities.

> [!question] Practice: How likely is a step?
> In the app this gives a new task with new numbers each time.

For meetings that lie further away, the numbers add up: +0.55 by November means about two steps, no matter when.

## Step 3: How good is such an estimate?

A method that shows its forecasts should also show its mistakes. The page takes the yields of three earlier days, makes the same calculation, and compares with what came.

> [!example] In the app: WIRP
> The *Show me* button opens the Terminal tab, runs `WIRP` and outlines the part described here.
>
> What the same method expected for today, and by how much it missed.

| Made | It expected for 23 December 2026 | It was | Off by |
|---|---|---|---|
| 3 months before | 4.42 % | 4.13 % | −0.30 |
| 6 months before | 4.00 % | 4.13 % | +0.13 |
| 1 year before | 3.37 % | 4.13 % | **+0.76** |

A year ago, the market expected a cut. Instead, the Fed raised its rate twice. The estimate was wrong by **three whole steps**, and nobody had been stupid: in between, oil had become much more expensive ([[AC E2.9 One year, one chain - from a strait to the key rate|One year, one chain: from a strait to the key rate]]).

So read the path as "what is believed today", never as "what will be".

## Step 4: Why it matters for prices

What is expected is already in the price. Only the difference moves it:

- 72 % is priced in, and the step comes: a small surprise, the missing 28 %.
- 72 % is priced in, and nothing happens: a large surprise.

> Before a decision, write down what is priced in. Afterwards you know whether the news was news.

> [!info] What the method cannot see
> - Lenders want something extra for waiting. That makes far-away rates look too high, by some tenths.
> - Short loans are also in demand as a safe place, which pushes their yield down. The app measures this difference for the one-month loan and assumes the same for all lengths.
> - Professionals use futures on the key rate, which are cleaner. Their prices are sold, not given away, so the app does not have them.
>
> That is why every number on the page is marked as an **estimate**.

## Check yourself

**1. Three months pay 4.0 %, six months 3.9 %. What do lenders expect for the second three months?**

- A. 4.1 %
- B. 3.9 %
- C. 3.8 %

> [!success]- Answer
> **C. 3.8 %** 2 × 3.9 − 4.0 = 3.8: lower rates later.

**2. A rise of 0.25 is priced in completely, and it comes. What should prices do?**

- A. Little, because it was expected
- B. Fall sharply
- C. Rise sharply

> [!success]- Answer
> **A. Little, because it was expected** Look at what the bank says about the *next* steps instead.

**3. The estimate of a year ago missed by 0.76. What follows?**

- A. The method is useless
- B. It shows beliefs of its day, and those can be far off a year ahead
- C. The Fed made a mistake

> [!success]- Answer
> **B. It shows beliefs of its day, and those can be far off a year ahead** Between then and now, something happened that nobody could price.

**4. Why is the estimate for a decision in ten months probably a little too high?**

- A. Because of the weekend
- B. Because banks lie
- C. Because lenders want something extra for waiting longer

> [!success]- Answer
> **C. Because lenders want something extra for waiting longer** This extra looks like a higher expected rate, but is not one.

---

Up: [[Academy Index]] · Previous: [[AC E2.4 What is left after inflation|What is left after inflation]] · Next: [[AC E2.6 Which currency is moving|Which currency is moving?]]
