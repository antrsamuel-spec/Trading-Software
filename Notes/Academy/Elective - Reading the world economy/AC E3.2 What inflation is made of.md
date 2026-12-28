---
tags: [academy, lesson]
lesson: inflation-parts
path: optional
minutes: 24
source: frontend/src/academy/lessons/e2-2-inflation-parts.lesson
---

# E3.2 What inflation is made of

> **In plain words:** Take the consumer price index apart: weights, changes, and what each part adds. Then see why the same 3.7 % can mean two very different things.

Up: [[Academy Index]] · Previous: [[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]] · Next: [[AC E3.3 The yield curve in two and three dimensions|The yield curve in two and three dimensions]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E3.2 · about the Terminal tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]]

> [!abstract]- Words used here
> - **Percentage point**: The difference between two percentages: from 3 % to 4 % is one point.

## What you will learn

1. One number, hundreds of prices
2. The four groups
3. Why everyone talks about the core
4. The picture over time
5. Month by month
6. Rebuild the total yourself
7. Where surprises come from
8. Questions to check yourself
9. In short
10. Check yourself (4 questions)

## Step 1: One number, hundreds of prices

The consumer price index follows a basket: bread, rent, petrol, a haircut. Every part has a **weight**, its share of an average household's spending. What a part adds to inflation is weight times change.

> Energy had about 6.5 % of the weight a year ago, and its prices rose by 13.9 %. 6.5 % of 13.9 = **0.9 points**. Without energy, inflation of 3.7 % would have been below 3.

> [!question] Practice: What does one part add to inflation?
> In the app this gives a new task with new numbers each time.

A small part can move the total if it moves wildly. A large part moves it even when it creeps.

## Step 2: The four groups

![[fig-inflation-stack.svg]]
*Figure: Services add more than half, although their prices rose far less than those of energy.*

> [!example] In the app: ECST CPI
> The *Show me* button opens the Terminal tab, runs `ECST CPI` and outlines the part described here.
>
> Every part in the newest month: its weight, the last three months, the year, and what it adds.

| Group | How it behaves |
|---|---|
| **Food** | Follows harvests and transport; people notice it every week |
| **Energy** | Jumps up and down with the price of oil |
| **Goods** | Cars, clothing, furniture; much is imported |
| **Services** | Rent, insurance, doctors, restaurants; follows pay, slow and stubborn |

**Housing** alone is more than a third of the basket. New rents reach the index only when old contracts are renewed, so it lags behind the market by about a year.

## Step 3: Why everyone talks about the core

*Core* inflation leaves out food and energy. Not because people do not need them, but because they jump: a spike in petrol is often gone after some months, and a central bank can do nothing about it.

What the central bank fears is the stubborn part. So these two cases with the same total are not the same:

| | Case A | Case B |
|---|---|---|
| Total | 3.7 % | 3.7 % |
| Made by | Energy, after a crisis | Services and rent |
| Likely course | Falls when the price of oil falls | Stays until pay rises less |
| Pressure to raise rates | Smaller | Larger |

## Step 4: The picture over time

> [!example] In the app: ECST CPI
> The *Show me* button opens the Terminal tab, runs `ECST CPI` and outlines the part described here.
>
> Each bar is one month: what the four groups added to inflation over a year. The line is the total.

Look at the colours, not only at the height. In 2022, goods and energy made much of the bar. Later, services carried most of it. Whoever saw that knew why inflation fell quickly at first, and slowly afterwards.

## Step 5: Month by month

The small bars at the right show the last 13 monthly changes of each part. They tell you earlier than the yearly figure when something turns.

- 0.17 % a month is about 2 % a year: that is the goal.
- 0.3 % a month is about 3.7 % a year.

> In November 2026 energy fell by 4.6 % in one month, and all prices together by 0.1 %. Over a year, energy was still 13.9 % more expensive. Both numbers are right, and they point in opposite directions.

> [!tip] Tip
> On the day of a report, ask in this order: What did the core do over the **month**? Was it services or goods? Only then look at the headline.

## Step 6: Rebuild the total yourself

The total is nothing but the sum of weight times change. The same holds for the core, with food and energy taken out and the rest weighted anew.

> [!example] Exercise: Total and core from the parts
> Write `inflation(parts)`. `parts` is a list of `(name, weight, change)` with the weight in percent of the basket and the change in percent. Return `(total, core)`. The total is the sum of `weight * change` divided by the sum of weights. The core does the same without the parts named `"food"` and `"energy"`.
>
> Start from:
> ```python
> def inflation(parts):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def inflation(parts):
>     def mean(rows):
>         return sum(w * c for _, w, c in rows) / sum(w for _, w, _ in rows)
>     return mean(parts), mean([r for r in parts if r[0] not in ("food", "energy")])
> ```

## Step 7: Where surprises come from

Markets react to the difference between the figure and what was expected, not to the figure. A report of 3.7 % is a shock when 3.3 % was expected, and a relief when 4.1 % was. The app shows the figures and their parts; it does not show expectations. Note what you expect before the report, so you know afterwards whether you were surprised ([[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]] shows the hour in which it lands).

## Step 8: Questions to check yourself

1. Energy has 6 % of the weight and falls by 5 % in a month. What does it do to that month's total?
2. Core rises by 0.4 % a month for three months. What yearly pace is that?
3. Why can rents in the index still rise while new rents fall?

> [!info] Answers
> 1. It takes away 0.06 × 5 = **0.3 points**.
> 2. 1.004¹² − 1 = **4.9 %**.
> 3. The index follows all contracts; most were signed long ago and are renewed later.

## Step 9: In short

- What a part adds is its weight times its change.
- Energy jumps and often returns; services are slow and stubborn.
- Monthly core changes tell the turn first.

## Check yourself

**1. Clothing is 2.4 % of the basket and rises by 5 %. What does it add?**

- A. 0.12 points
- B. 5 points
- C. 2.4 points

> [!success]- Answer
> **A. 0.12 points** 2.4 % of 5 = 0.12.

**2. Inflation is high because of petrol, while services are calm. What is likely?**

- A. The central bank must act at once
- B. It can fall by itself when oil gets cheaper
- C. Rents will double

> [!success]- Answer
> **B. It can fall by itself when oil gets cheaper** Energy jumps both ways. Services are the stubborn part.

**3. Why does housing in the index follow the market with a delay?**

- A. The office is slow
- B. Houses are not in the basket
- C. Most rents change only when a contract is renewed

> [!success]- Answer
> **C. Most rents change only when a contract is renewed** New rents are a small part of all rents at any time.

**4. Core prices rise by 0.3 % a month. What yearly pace is that?**

- A. 0.3 %
- B. About 3.7 %
- C. About 12 %

> [!success]- Answer
> **B. About 3.7 %** 1.003 multiplied by itself twelve times is 1.0366.

---

Up: [[Academy Index]] · Previous: [[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]] · Next: [[AC E3.3 The yield curve in two and three dimensions|The yield curve in two and three dimensions]]
