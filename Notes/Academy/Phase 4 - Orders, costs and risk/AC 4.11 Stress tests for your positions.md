---
tags: [academy, lesson]
lesson: stress-tests
path: required
minutes: 10
source: frontend/src/academy/lessons/p4-11-stress-tests.lesson
---

# 4.11 Stress tests for your positions

> **In plain words:** See what your positions would lose in a shock, in the crashes of the past and on an ordinary day, and what such numbers leave out.

Up: [[Academy Index]] · Previous: [[AC 4.10 News and sudden moves|News and sudden moves]] · Next: [[AC 4.12 Notes, files and a copy of everything|Notes, files and a copy of everything]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | A tool of this app |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.11 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]

> [!abstract]- Words used here
> - **Bid**: A waiting order to buy.
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Volatility**: How much the price moves, in either direction.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.

## What you will learn

1. One question before any other
2. Reading the table
3. Shocks
4. Past moves
5. Ordinary days
6. What is missing
7. Check yourself (4 questions)

## Step 1: One question before any other

Most people ask "how much can I gain?". The better first question is: **what happens to everything I hold if the market falls 30 % tonight?** Coins that look different fall together on such days. Three long positions are then one large one.

`RISK` answers it for positions you type in. They stay in this browser. The app reads nothing from an exchange and sends no orders.

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type RISK and press Enter. Enter a coin and an amount, and press Add. A minus in front of the amount means short.

Options come from the calculator: build one with `OVME` and press **Add to RISK** ([[AC 2.12 Options in the terminal|Options in the terminal]]).

## Step 2: Reading the table

- **Gain**: against the price you paid.
- **Per +1 %**: what a rise of 1 % brings. Below zero, you earn from falls.
- **Gamma, Vega, Theta**: only options have them. They say how the first number changes, what volatility brings, and what a day costs.

> You are long 0.5 BTC at 43,000. One percent is 430 dollars per coin, so **Per +1 %** shows 0.5 × 430 = **215 $**.

The line **Together** assumes that all coins move by the same share at once.

## Step 3: Shocks

The grid shows the result for moves of the price (columns) and, if you hold options, of volatility (rows). Every option is priced again for each field, because its delta changes on the way.

**As usual with Bitcoin** asks: if Bitcoin falls 20 %, how far do the other coins usually fall? It uses how each coin moved with Bitcoin over the past year. If that number is 1.4, a coin falls 1.4 × 20 % = **28 %** in this column. **All the same** lets every coin fall 20 %.

> [!tip] Tip
> Look for the worst field, not for the average one. Then ask whether you could pay that loss without being forced to close anything.

## Step 4: Past moves

Shocks are made up. These days were real: the panic of March 2020, when Bitcoin closed 40 % lower in one day, the collapses of Terra and FTX, and others. Three strong rallies are in the list too, for short positions. **RISK PAST** sends today's positions through them.

A sign **≈** means that a coin did not exist yet; its move is estimated from Bitcoin's. And a warning: these are moves from close to close. During the day it often went much further, and a position with leverage does not come back when the price does.

## Step 5: Ordinary days

**RISK DAYS** takes each of the past 365 days and applies it to today's positions.

- **19 of 20 days, no worse than**: professionals call this *value at risk, 95 %*. One day in twenty was worse. That is more than once a month.
- **The other days, on average**: how bad it was on those days (*expected shortfall*). This number is the more honest one.

> The result reads 800 dollars, and 1,300 for the other days. So on about 18 days of the year the loss was above 800, and on average 1,300 on those days.

> [!warning] Careful
> Both numbers know only the past year. After a calm year they are small, exactly when people are careless. They never tell you the largest possible loss.

## Step 6: What is missing

- **Liquidation.** With leverage the exchange closes a position long before the coin has lost 30 % ([[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]). The stress test does not know your margin.
- **Funding and fees.**
- **No way out.** In a crash the bid disappears. The price in the table may be one at which nobody buys.

Treat every number here as the friendly version.

## Check yourself

**1. You are long BTC, ETH and SOL with the same amount each. How many independent bets is that?**

- A. Three
- B. Closer to one: on bad days they fall together
- C. None, the risk cancels out

> [!success]- Answer
> **B. Closer to one: on bad days they fall together** Correlation rises in a crash, when you would need the difference most.

**2. "19 of 20 days, no worse than −500 $". What is true?**

- A. You can never lose more than 500 $ in a day
- B. About one day in twenty was worse than that
- C. You lose 500 $ a day on average

> [!success]- Answer
> **B. About one day in twenty was worse than that** It says nothing about how bad the twentieth day was. The next number does.

**3. Bitcoin falls 20 %, and a coin usually moves 1.5 times as far. What does the grid assume?**

- A. It falls 20 %
- B. It falls 30 %
- C. It falls 13 %

> [!success]- Answer
> **B. It falls 30 %** 1.5 × 20 % = 30 %, with "As usual with Bitcoin".

**4. Your position with ten times leverage shows a loss of 30 % of its size in a past crash. What would really have happened?**

- A. A loss of 30 % of the margin
- B. The exchange would have closed it long before
- C. Nothing, the price came back

> [!success]- Answer
> **B. The exchange would have closed it long before** At ten times leverage a fall of less than 10 % uses up the margin.

---

Up: [[Academy Index]] · Previous: [[AC 4.10 News and sudden moves|News and sudden moves]] · Next: [[AC 4.12 Notes, files and a copy of everything|Notes, files and a copy of everything]]
