---
tags: [academy, lesson]
lesson: currency-strength
path: optional
minutes: 9
source: frontend/src/academy/lessons/e2-6-currency-strength.lesson
---

# E2.6 Which currency is moving?

> **In plain words:** Every exchange rate has two sides. Find out which one moved, and what that does to the price of a coin.

Up: [[Academy Index]] · Previous: [[AC E2.5 Where the key rate may go|Where the key rate may go]] · Next: [[AC E2.7 Oil and gas - much or little for the season|Oil and gas: much or little for the season?]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.6 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.11 The world economy on one screen|The world economy on one screen]]

> [!abstract]- Words used here
> - **Priced in**: Already contained in the price, because many expect it.

## What you will learn

1. One price, two currencies
2. What it does to a coin
3. What moves a currency
4. List or matrix
5. Check yourself (4 questions)

## Step 1: One price, two currencies

"The euro fell by 2.4 % against the dollar." Did the euro get weak, or the dollar strong? One rate cannot tell. Eight currencies can.

> [!example] In the app: FX MATRIX 1M
> The *Show me* button opens the Terminal tab, runs `FX MATRIX 1M` and outlines the part described here.
>
> Each line is a currency, each column what it is measured against. The strongest stands at the top. Click a cell, and its pair appears in the chart.

The last column, **Against all**, is the average of the seven changes in the line. It is the currency on its own.

> One month up to 24 December 2026: the dollar rose against **all** seven, by 1.8 % on average. The euro lost 2.4 % against the dollar, but only 0.7 % against the yen, nothing against the pound, and it gained 0.7 % on the franc. So the dollar did most of it, and the euro a little.

## Step 2: What it does to a coin

Coins are priced in dollars. If the dollar gets stronger, the same coin costs fewer of them.

> Bitcoin falls by 3 % in dollars while the euro falls by 2.4 % against the dollar. In euros: 0.97 ÷ 0.976 − 1 = **−0.6 %**. Someone in Berlin hardly lost anything.

> [!question] Practice: The same coin in another currency
> In the app this gives a new task with new numbers each time.

Before you search for a reason why a coin fell, look at this page. If gold, coins and most currencies fell together by a similar amount, there is one reason, and it is the dollar.

## Step 3: What moves a currency

| Force | Where to look |
|---|---|
| **Interest**: money goes where it earns more | `ECON`, the gap between two countries' rates, `GC BOTH` |
| **Inflation**: money that loses value faster gets weaker over years | `COUN` |
| **Fear**: in a crisis many buy dollars, francs and yen | the news |
| **Goods**: countries that sell oil or ore gain when these get expensive | `ENRG`, `SHIP` |

These pull in different directions. High interest attracts money, but if it is high *because* inflation is high, the gain is eaten up.

> [!warning] Careful
> The rates are reference rates: one per banking day, set in the afternoon in Frankfurt. For "what happened in the last hour" they are of no use.

## Step 4: List or matrix

- **List**: one currency against all others, over five periods, with its low and high of 90 days.
- **Matrix, rates**: what one of each buys.
- **Matrix, changes** over a day, a week, a month or three months: the strength table from above.

Compare two periods. Strong over three months and weak over a week can be a pause or a turn. The table cannot say which.

## Check yourself

**1. The franc falls against all seven other currencies. What happened?**

- A. The seven others got strong for the same reason
- B. Something about the franc itself
- C. The table is broken

> [!success]- Answer
> **B. Something about the franc itself** If one line is red everywhere, that currency moved.

**2. A coin rises by 2 % in dollars while the dollar loses 2 % against everything. What did the coin do?**

- A. Almost nothing: the dollar moved
- B. It rose by 4 %
- C. It fell

> [!success]- Answer
> **A. Almost nothing: the dollar moved** Measured in any other currency, the coin stood still.

**3. A country has high interest and even higher inflation. Is its currency certain to rise?**

- A. Yes, high interest always wins
- B. Yes, as long as the interest rises
- C. No: what is left after inflation is negative

> [!success]- Answer
> **C. No: what is left after inflation is negative** What counts for lenders is what remains after prices have risen.

**4. You look for the reason of a jump ten minutes ago. Is this page the right place?**

- A. Yes, the rates are live
- B. No, there is only one rate per banking day
- C. Yes, but only for the euro

> [!success]- Answer
> **B. No, there is only one rate per banking day** Reference rates are for days and months.

---

Up: [[Academy Index]] · Previous: [[AC E2.5 Where the key rate may go|Where the key rate may go]] · Next: [[AC E2.7 Oil and gas - much or little for the season|Oil and gas: much or little for the season?]]
