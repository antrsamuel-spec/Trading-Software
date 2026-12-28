---
tags: [academy, lesson]
lesson: one-year-chain
path: optional
minutes: 26
source: frontend/src/academy/lessons/e2-9-one-year-chain.lesson
---

# E3.9 One year, one chain: from a strait to the key rate

> **In plain words:** Follow 2026 through six pages of the app, see how one event travels from ships to interest rates, and where the chain breaks.

Up: [[Academy Index]] · Previous: [[AC E3.8 Straits, ships and pictures from space|Straits, ships and pictures from space]] · Next: [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 26 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E3.9 · about the Terminal tab |
| Demonstrations | 0 on the chart, 4 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]], [[AC E3.2 What inflation is made of|What inflation is made of]], [[AC E3.5 Where the key rate may go|Where the key rate may go]], [[AC E3.7 Oil and gas - much or little for the season|Oil and gas: much or little for the season?]] and [[AC E3.8 Straits, ships and pictures from space|Straits, ships and pictures from space]]

> [!abstract]- Words used here
> - **Key rate**: The interest rate that a central bank sets.
> - **Yield**: What a loan to a government pays per year, in percent.

## What you will learn

1. The pages belong together
2. First, the ships
3. Then oil
4. Then prices in the shops
5. Then interest
6. And the dollar and the coins?
7. What the chain is good for
8. Find the delay yourself
9. Questions to check yourself
10. In short
11. Check yourself (4 questions)

## Step 1: The pages belong together

The lessons before this one looked at one page each. The world does not. 2026 is a good year to practise: something happened at sea, and you can follow it through one page after the other. All numbers here are from the app.

## Step 2: First, the ships

> [!example] In the app: SHIP HORMUZ
> The *Show me* button opens the Terminal tab, runs `SHIP HORMUZ` and outlines the part described here.
>
> Ships a day through the Strait of Hormuz: the last twelve months, and the twelve before.

In February 2026, 78 ships passed the strait on an average day. In March it was **3**. It stayed below 13 all year.

## Step 3: Then oil

> [!example] In the app: ENRG PRICE
> The *Show me* button opens the Terminal tab, runs `ENRG PRICE` and outlines the part described here.
>
> The price of US crude oil by week.

| Week to | A barrel of US oil |
|---|---|
| 27 February | 66 dollars |
| 13 March | 92 |
| 3 April | **106** |
| 3 July | 70 |
| 23 October | 107 |
| 18 December | 81 |

The price rose by 60 % within five weeks. Then the governments opened their reserves. The American one shrank from 415 to 259 million barrels.

## Step 4: Then prices in the shops

> [!example] In the app: ECST CPI
> The *Show me* button opens the Terminal tab, runs `ECST CPI` and outlines the part described here.
>
> What each group added to inflation, month by month.

Consumer prices were 2.4 % higher than a year before in February, 3.3 % in March, 3.8 % in April and **4.2 %** in May. At first nearly all of the rise came from energy. Services followed later, and more slowly.

## Step 5: Then interest

> [!example] In the app: WIRP
> The *Show me* button opens the Terminal tab, runs `WIRP` and outlines the part described here.
>
> The key rate, and where short government loans see it going.

A year before, lenders had expected a *cut*. The Fed waited for half a year, as it often does when energy is the reason. It raised its rate on 16 September and on 9 December. Two-year yields, which run ahead, had been rising since April: from 3.5 % in February to 4.4 % in early September.

## Step 6: And the dollar and the coins?

More interest in dollars, and a stronger dollar at the end of the year ([[AC E3.6 Which currency is moving|Which currency is moving?]]). Up to here every link holds. And Bitcoin?

| Date in 2026 | Bitcoin | Two-year yield |
|---|---|---|
| 1 March | 65,800 | 3.5 % |
| 1 May | 78,200 | 3.9 % |
| 1 July | 60,000 | 4.2 % |
| 1 October | **84,900** | 4.8 % |
| 24 December | 49,200 | 4.9 % |

It rose by a third while yields climbed, reached its high of autumn when they were at their highest so far, and then lost two fifths.

> [!warning] Careful
> The chain explains oil, inflation and rates rather well, *afterwards*. For Bitcoin it explains some months and not others. Whoever knew in March exactly what oil, inflation and the Fed would do would still not have known the price of Bitcoin on any day.

## Step 7: What the chain is good for

1. **To know which page comes next.** When a strait closes, oil follows in days, prices in weeks, central banks in months.
2. **To know what is old.** When inflation is reported, the oil price behind it is up to six weeks old.
3. **To recognise a surprise.** Each link has its own expectation. News is what breaks one.
4. **Not** to predict a coin. For that, an idea needs rules and a test ([[AC 6.14 From idea to evidence - a research routine|From idea to evidence: a research routine]]).

> [!info] Was it really the strait?
> The order in time fits: first ships, then oil, then prices, then rates. That is not proof. Other things happened in the same year, and we chose this example *because* it fits so well. A fair test would list all large drops in traffic since 2019 and count how often oil followed. `DATA` has the straits as a file ([[AC 6.16 Data as files - check it yourself|Data as files: check it yourself]]).

## Step 8: Find the delay yourself

"Oil moves first, prices in the shops follow." With two monthly series you can ask by how many months:

> [!example] Exercise: By how many months does it follow?
> Write `best_lag(first, second, most)`. For each lag from 0 to `most`, pair `first[i]` with `second[i + lag]` and compute the correlation. Return the lag with the highest correlation. All series are long enough.
>
> Start from:
> ```python
> def best_lag(first, second, most):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def best_lag(first, second, most):
>     def corr(lag):
>         a = np.array(first[:len(first) - lag], dtype=float)
>         b = np.array(second[lag:], dtype=float)
>         return np.corrcoef(a, b)[0, 1]
>     return max(range(most + 1), key=corr)
> ```

Look at the last line of the check: **with pure noise, a best lag comes out too.** Whoever tries thirteen delays and reports the best has searched ([[AC E1.2 How much of it is luck|How much of it is luck?]]). Name the delay you expect first, then test that one.

## Step 9: Questions to check yourself

1. Why did the Fed wait half a year?
2. You find that coins follow oil "after 11 weeks". What do you ask?
3. Which link of the chain was weakest in 2026?

> [!info] Answers
> 1. Energy jumps often pass; it waited to see whether other prices followed.
> 2. How many delays were tried, and whether it holds in other years.
> 3. The last one: from rates to Bitcoin.

## Step 10: In short

- One event can travel from ships to rates over months.
- Each link has its own expectation; surprise moves prices.
- A delay found by searching is a guess until it holds on new data.

## Check yourself

**1. In which order did the shock travel?**

- A. Key rate, prices, oil, ships
- B. Ships, oil, prices in the shops, key rate
- C. Prices in the shops, ships, key rate, oil

> [!success]- Answer
> **B. Ships, oil, prices in the shops, key rate** Each link needs time: days, weeks, then months.

**2. Why did the Fed not raise its rate at once in spring?**

- A. It did not know about the oil price
- B. It was on holiday
- C. A jump in energy often passes, so it waited to see whether other prices followed

> [!success]- Answer
> **C. A jump in energy often passes, so it waited to see whether other prices followed** It fears the stubborn part of inflation, not the jumpy one.

**3. Two-year yields rose months before the first step of the Fed. What does that show?**

- A. Lenders acted on what they expected
- B. The Fed follows the ships
- C. Yields are random

> [!success]- Answer
> **A. Lenders acted on what they expected** Expectations move first, decisions later.

**4. The chain fits 2026 well. Why is that no proof that it works for trading?**

- A. Because 2026 is over
- B. The example was chosen because it fits, and Bitcoin did not follow it
- C. Because oil is not a coin

> [!success]- Answer
> **B. The example was chosen because it fits, and Bitcoin did not follow it** A fair test counts all cases, also those in which nothing followed.

---

Up: [[Academy Index]] · Previous: [[AC E3.8 Straits, ships and pictures from space|Straits, ships and pictures from space]] · Next: [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]]
