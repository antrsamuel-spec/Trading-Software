---
tags: [academy, lesson]
lesson: coin-pages
path: required
minutes: 9
source: frontend/src/academy/lessons/p2-10-coin-pages.lesson
---

# 2.10 Know the coin, and compare it

> **In plain words:** Read supply and market value, judge funding and positions in depth, and compare coins fairly.

Up: [[Academy Index]] · Previous: [[AC 2.9 The whole market at a glance|The whole market at a glance]] · Next: [[AC 2.11 The world economy on one screen|The world economy on one screen]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.10 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.9 The whole market at a glance|The whole market at a glance]]

## What you will learn

1. How big is it really?
2. Where the index price comes from
3. Funding in depth: FUND
4. Who is positioned how: OI
5. Compare coins: COMP
6. Are my coins really different? CORR
7. Check yourself (5 questions)

## Step 1: How big is it really?

A coin at $0.0001 is not cheap, and a coin at $45,000 is not expensive. The price of one coin says nothing until you know **how many coins exist**. `DES` answers that under **The coin**.

| Line | What it means |
|---|---|
| **Market value** | Circulating coins × price now |
| **Circulating** | Coins that exist and can be traded |
| **Maximum** | The most there can ever be, if the coin has a limit |
| **Already issued** | Circulating as a share of the maximum |
| **Value at maximum** | What the coin would be worth in total if every coin existed at the price of now |
| **Open contracts** | Open interest on this exchange as a share of the market value |

An example. A coin trades at $2, with 100 million coins circulating and a maximum of 1 billion:

> Market value: 100 million × $2 = **$200 million**. Value at maximum: 1 billion × $2 = **$2 billion**. Already issued: **10 %**.

Nine of ten coins are still to come. If they reach the market and nobody new buys, the price has to fall. That does not say when or whether it happens, but it is the first thing to look up.

> [!warning] Careful
> Supply figures come from a second source, CoinLore, and projects count "circulating" in different ways. Several coins can share a ticker, so the app shows a supply only if that source's price agrees with the exchange's within 3 %. For some coins, above all new ones, nothing is shown.

Under **Performance**, `DES` shows the change over 7, 30, 90 and 365 days, the highest and lowest price of the year, and the yearly volatility.

## Step 2: Where the index price comes from

Liquidations follow the mark price, and the mark price follows the **index price**: an average of several spot exchanges. At the bottom of `DES`, open **Where the index price comes from** to see each exchange with its weight and its price.

For a large coin there are many exchanges with almost the same price. For a small one there may be only two or three. Then one exchange with a strange price can move the index, and with it your liquidation.

## Step 3: Funding in depth: FUND

Below the payments, `FUND` shows the **premium**: how far the contract was above or below the index price, hour by hour. Funding is calculated mostly from this premium. So the premium moves first, and the payment follows.

**Largest allowed** is the exchange's limit for one payment. It matters in extreme markets: at the limit, funding can no longer pull the contract back to the index price. It is missing where the exchange publishes none.

## Step 4: Who is positioned how: OI

`OI` shows three things under the open interest:

- **All accounts**: the share of accounts that are long. Every account counts the same, large or small.
- **Largest accounts**: the fifth of accounts with the most money, weighted by the size of their positions.
- **Volume where the buyer was in a hurry**: above 50 %, more was bought at the ask than sold at the bid.

Suppose 70 % of all accounts are long, but only 48 % of the largest accounts' positions. Many small traders are long, and the large ones are not. It does not tell you who is right.

## Step 5: Compare coins: COMP

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type BTC COMP ETH SOL 90D and press Enter.

All lines start at zero on the same day, so you compare only the moves. Up to six coins fit. If one coin was listed later, all start on its first day; otherwise the comparison would be unfair.

| Column | What it means |
|---|---|
| **Change** | From the start of the chart to the price now |
| **Volatility, yearly** | Typical size of the moves. 80 % is twice as restless as 40 % |
| **Deepest fall** | The worst fall from an earlier high in this period |
| **Moves like BTC** | Correlation: 1 moves exactly alike, 0 no connection, −1 the opposite way |
| **Per 1 % of BTC** | How much the coin usually moved when Bitcoin moved 1 %, also called beta |

Read them together. A coin with correlation 0.85 and 1.60 % per 1 % of Bitcoin mostly does what Bitcoin does, only more strongly. If it rose 16 % while Bitcoin rose 10 %, it did just what was to be expected.

> [!info] Why the two last columns differ
> Correlation says how reliably two coins move together, beta says how far. A coin can have a low correlation and a high beta: it moves a lot, but mostly for its own reasons. Both are calculated from finished candles: hourly ones for 7 days, 4-hour ones for 30 days and daily ones for the longer periods. Both change over time, and in a crash nearly all correlations rise. Protection that you counted on can be gone just when you need it.

## Step 6: Are my coins really different? CORR

`CORR` shows the correlation of every pair in a watchlist. `CORR MAJORS 1Y` takes the list "Majors" over a year. The stronger the colour, the closer two coins move together. Click a number to compare the pair.

Holding five coins that all have 0.9 with each other is nearly the same as holding one coin with five times the size. The column **Average** shows which coin moves most on its own.

## Check yourself

**1. A coin costs $0.50. 200 million coins circulate, the maximum is 2 billion. What is its market value?**

- A. $1 billion
- B. $100 million
- C. $0.50

> [!success]- Answer
> **B. $100 million** 200 million × $0.50 = $100 million. One billion would be the value at maximum.

**2. A coin shows 2.00 % per 1 % of Bitcoin and a correlation of 0.90. Bitcoin rose 5 % and the coin 10 %. What fits best?**

- A. The coin was unusually strong
- B. The coin did what it usually does when Bitcoin rises
- C. The coin had good news

> [!success]- Answer
> **B. The coin did what it usually does when Bitcoin rises** 2 × 5 % = 10 %. Only a move clearly beyond that would be the coin's own.

**3. All five coins in your list have correlations near 0.9. What does holding all five give you?**

- A. Five independent chances
- B. Protection when the market falls
- C. About the same risk as one coin with the total size

> [!success]- Answer
> **C. About the same risk as one coin with the total size** They rise and fall together, so a bad day hits all five.

**4. 70 % of all accounts are long, and 48 % of the largest accounts' positions. What do you know?**

- A. The price will fall
- B. Many small accounts are long, while the largest are about balanced
- C. The data contradict each other

> [!success]- Answer
> **B. Many small accounts are long, while the largest are about balanced** One counts accounts, the other money. Neither says what the price does next.

**5. DES shows no supply for a new coin. Why?**

- A. The coin has no supply
- B. The app is broken
- C. The second source has no coin with this ticker and this price

> [!success]- Answer
> **C. The second source has no coin with this ticker and this price** Showing the supply of another coin with the same ticker would be worse than showing none.

---

Up: [[Academy Index]] · Previous: [[AC 2.9 The whole market at a glance|The whole market at a glance]] · Next: [[AC 2.11 The world economy on one screen|The world economy on one screen]]
