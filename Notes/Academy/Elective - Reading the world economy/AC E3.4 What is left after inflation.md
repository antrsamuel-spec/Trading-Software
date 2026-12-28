---
tags: [academy, lesson]
lesson: real-yields
path: optional
minutes: 24
source: frontend/src/academy/lessons/e2-4-real-yields.lesson
---

# E3.4 What is left after inflation

> **In plain words:** Split a yield into its two parts, find out which one moved, and see why the rest after inflation competes with gold and coins.

Up: [[Academy Index]] · Previous: [[AC E3.3 The yield curve in two and three dimensions|The yield curve in two and three dimensions]] · Next: [[AC E3.5 Where the key rate may go|Where the key rate may go]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E3.4 · about the Terminal tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E3.3 The yield curve in two and three dimensions|The yield curve in two and three dimensions]]

> [!abstract]- Words used here
> - **Yield**: What a loan to a government pays per year, in percent.
> - **Priced in**: Already contained in the price, because many expect it.

## What you will learn

1. Two loans, one difference
2. The inflation in between
3. Which part moved?
4. Why gold and coins are watched together with it
5. Month by month: together, not ahead
6. Questions to check yourself
7. In short
8. Check yourself (4 questions)

## Step 1: Two loans, one difference

The United States borrow in two ways:

- An **ordinary loan** pays a fixed interest. If prices rise faster than expected, the lender loses.
- A **protected loan** grows with consumer prices. Its yield is what the lender gets *on top of* inflation: the yield after inflation, also called the **real yield**.

![[fig-yield-parts.svg]]
*Figure: The same loan of ten years, split into its two parts, a year apart.*

> [!example] In the app: GC US REAL
> The *Show me* button opens the Terminal tab, runs `GC US REAL` and outlines the part described here.
>
> The yields after inflation, for loans of 5 to 30 years.

## Step 2: The inflation in between

The difference between the two loans is the inflation at which both would pay the same. It is called **priced-in inflation**, or *breakeven*.

> Ten years, 24 December 2026: 5.04 − 2.87 = **2.17 % a year**. Buyers of the ordinary loan accept its interest only if they expect about this much inflation, on average, for ten years.

> [!question] Practice: What inflation is priced in?
> In the app this gives a new task with new numbers each time.

> [!example] In the app: GC US INFLATION
> The *Show me* button opens the Terminal tab, runs `GC US INFLATION` and outlines the part described here.
>
> Click a length in the table, and its priced-in inflation appears here over time.

It is no pure forecast. Lenders also want something for the risk of being wrong, and protected loans are harder to sell quickly, which costs them a little yield.

## Step 3: Which part moved?

Now a rise in yields can be explained instead of only noticed:

| Within a year | Change |
|---|---|
| Ten-year yield | +0.89 |
| of this: after inflation | **+0.96** |
| of this: priced-in inflation | −0.07 |

The whole rise came from the real part. Consumer prices were 3.7 % higher than a year before, but lenders still trusted that this would pass. What had changed was the price of money itself.

Both cases would look the same on an ordinary chart of yields. They are not the same: in the one, trust in the currency gets weaker, in the other, money becomes scarcer.

## Step 4: Why gold and coins are watched together with it

Gold and most coins pay nothing. Whoever holds them gives up the real yield.

> At a real yield of −1 %, a safe loan loses buying power every year. Holding something that pays nothing costs nothing in comparison. At +2.9 %, 100,000 dollars give up about 2,900 dollars of buying power every year.

So rising real yields are a headwind for things without interest. How strong is it? Look at five years:

| Year | Real yield, ten years | Bitcoin | Fits the story? |
|---|---|---|---|
| 2022 | from −1.0 to +1.6 % | −64 % | yes |
| 2023 | from 1.6 to 1.7 % | +156 % | no |
| 2024 | from 1.7 to 2.2 % | +121 % | no |
| 2025 | from 2.2 to 1.9 % | −6 % | no |
| 2026, to 24 December | from 1.9 to 2.9 % | −44 % | yes |

Twice the headwind was strong, and three times something else was stronger. It is one force among several.

> [!warning] Careful
> "Real yields up, so Bitcoin down" would have been wrong for all of 2024. Two fitting years are easy to remember, three others easy to forget. Before you use a relation, count ([[AC 6.14 From idea to evidence - a research routine|From idea to evidence: a research routine]]).

## Step 5: Month by month: together, not ahead

A year-by-year table is short. So we took every month from 2022 to November 2026 and compared the change of the ten-year real yield with Bitcoin's change, **in the same month** and **in the month after**.

| Real yield in a month | Months | Bitcoin in the same month | Bitcoin in the month after |
|---|---|---|---|
| Rose | 32 | −1.4 % on average, fell in 17 | +4.8 %, fell in 13 |
| Fell | 27 | +5.2 %, fell in 10 | −2.1 %, fell in 14 |

In the same month the story fits: rising real yields went with weaker Bitcoin (a link of −0.28). One month later the sign turned (+0.23), and either number could be chance with 59 months. **A relation that holds at the same time is no forecast.** When you read "Bitcoin fell because yields rose", ask whether anyone could have known the yields before.

> [!example] Exercise: Together or ahead?
> Write `averages(driver, returns, lag)`. Both lists have one value per month. For each month `i`, pair `driver[i]` with `returns[i + lag]`, as far as it exists. Return `(up, down)`: the average return where the driver rose (above 0) and where it did not. Give `None` for an empty group.
>
> Start from:
> ```python
> def averages(driver, returns, lag):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def averages(driver, returns, lag):
>     pairs = [(driver[i], returns[i + lag]) for i in range(len(driver)) if i + lag < len(returns)]
>     mean = lambda xs: sum(xs) / len(xs) if xs else None
>     return mean([r for d, r in pairs if d > 0]), mean([r for d, r in pairs if d <= 0])
> ```

## Step 6: Questions to check yourself

1. Why can a strong same-month link be useless for trading?
2. A ten-year loan pays 5.0 %, the protected one 2.9 %. What inflation is priced in?
3. What would you need before believing a next-month relation?

> [!info] Answers
> 1. You learn the driver only as the month ends, when the price has moved too.
> 2. **2.1 % a year.**
> 3. A rule fixed beforehand, many more months, and a test on months after it ([[AC E1.14 After the test, lock it and wait|After the test, lock it and wait]]).

## Step 7: In short

- Real yield = ordinary yield minus priced-in inflation.
- Gold and coins pay nothing, so a high real yield competes with them.
- In 2022 to 2026 the link showed within a month, not from one month to the next.

## Check yourself

**1. An ordinary ten-year loan pays 4.4 %, the protected one 1.9 %. What does 2.5 % stand for?**

- A. The yearly inflation at which both loans pay the same
- B. The profit of the government
- C. The key rate

> [!success]- Answer
> **A. The yearly inflation at which both loans pay the same** 4.4 − 1.9 = 2.5: priced-in inflation.

**2. Yields rise by half a point, and priced-in inflation does not move. What rose?**

- A. The fear of inflation
- B. The yield after inflation
- C. The price of the bonds

> [!success]- Answer
> **B. The yield after inflation** The whole rise lies in the real part.

**3. Why does a high real yield make life harder for things that pay no interest?**

- A. They are taxed more
- B. They are forbidden then
- C. A safe alternative earns more buying power every year

> [!success]- Answer
> **C. A safe alternative earns more buying power every year** The comparison is what counts: what do you give up by holding it?

**4. The story fitted in two of five years. What do you learn?**

- A. The data are wrong
- B. The relation is real sometimes, and not a rule to trade by
- C. Real yields do not matter to anyone

> [!success]- Answer
> **B. The relation is real sometimes, and not a rule to trade by** One force among several can be drowned out for years.

---

Up: [[Academy Index]] · Previous: [[AC E3.3 The yield curve in two and three dimensions|The yield curve in two and three dimensions]] · Next: [[AC E3.5 Where the key rate may go|Where the key rate may go]]
