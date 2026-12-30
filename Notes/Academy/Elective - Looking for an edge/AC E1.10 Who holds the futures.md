---
tags: [academy, lesson]
lesson: edge-cot
path: optional
minutes: 45
source: frontend/src/academy/lessons/e4-10-positions.lesson
---

# E1.10 Who holds the futures

> **In plain words:** Every few days the US regulator publishes how long or short funds, asset managers, dealers and producers are. How to read it, why the day of publication decides everything in a test, what a short position often really is, and what our tests found.

Up: [[Academy Index]] · Previous: [[AC E1.9 Another market as a condition|Another market as a condition]] · Next: [[AC E1.11 Spot and contract|Spot and contract]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.10 · about the Terminal and Research window tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

## What you will learn

1. A list of who holds what
2. A short position is not always a bet
3. The day that matters
4. Unusual, compared with what?
5. What we tested
6. How to use it
7. Questions to check yourself
8. In short
9. Check yourself (4 questions)

## Step 1: A list of who holds what

Every futures contract has a buyer and a seller. Large traders in the US have to report their positions to the regulator, the **CFTC** (Commodity Futures Trading Commission). It adds them up by kind of trader and publishes the sums: the **Commitments of Traders** report.

The app shows it on the page `COT`, for coins traded at the exchange in Chicago (Bitcoin, Ether, Solana, XRP), for stock indexes, currencies, the US government bond, metals and energy.

> [!example] In the app: BTC COT
> The *Show me* button opens the Terminal tab, runs `BTC COT` and outlines the part described here.
>
> **The newest report in one sentence.** How long or short the funds are, the change since the report before, the day it became public, and how unusual that is for them.

| Group | In financial futures | In commodities |
|---|---|---|
| Speculators | **Hedge funds** | **Funds** (managed money) |
| Institutions | Asset managers | Swap dealers |
| Trade | Banks and dealers | **Producers and merchants** |
| Rest | Small traders | Small traders |

The number shown is **net**: long minus short, in percent of all open contracts.

$$ \text{net \%} = \frac{\text{long} - \text{short}}{\text{open contracts}} \times 100 $$

> [!question] Practice: How long are they?
> In the app this gives a new task with new numbers each time.

Because every long is somebody's short, the nets of all groups together make zero. When one group is very long, somebody else is very short. There is no report that says "the market is long".

## Step 2: A short position is not always a bet

The funds are often heavily **short** Bitcoin futures. That sounds like a bet on a fall. Much of it is not: a fund buys Bitcoin itself (or shares of a fund that holds it) and sells the future against it. The future is a little dearer than the coin, and that difference is the profit. Whether the price rises or falls hardly matters to them. It is called a **carry** or **basis** trade.

So a large short position of funds can mean that the carry pays well, not that anyone expects lower prices. Producers of oil or gold are short for a similar reason: they sell today what they will dig up tomorrow.

> [!example] In the app: BTC COT
> The *Show me* button opens the Terminal tab, runs `BTC COT` and outlines the part described here.
>
> **The history.** Look for the change, not the level: a group that is always short says little by being short.

## Step 3: The day that matters

A report shows the positions of one day and is published days later, at 15:30 in New York. For years that was the positions of a **Tuesday**, public on the **Friday** after it. Since late 2026 there are two reports a week: of Monday (public on Wednesday) and of Wednesday (public on Friday).

A test that uses the report on the day of the positions reads the future. The difference is three days, and three days are enough to turn nothing into a wonderful result.

It gets worse. In the autumn of 2025 the US government was closed for six weeks, and the report of 30 September appeared on **19 November**, fifty days later. Every report of those weeks was late. The app therefore stamps each report with the day it really appeared, from the regulator's own announcements, and uses it from then on. Around holidays it waits two business days longer than the rule, to be safe. Reports from before 2023 are not used, because their publication days were not checked.

![[fig-cot-delay.svg]]
*Figure: What a test may know, and when. The positions are of Tuesday; the market learns them on Friday.*

> [!example] Exercise: Only what was public
> A report is a pair `(public, value)`: the day it was published and the number in it. Days are whole numbers. Write `known(day, reports)`: the value of the **latest report published before** `day`, or `None` if there is none. A report published on `day` itself does not count: it appears in the afternoon, and you decide at the start of that day.
>
> Start from:
> ```python
> def known(day, reports):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def known(day, reports):
>     seen = [(public, value) for public, value in reports if public < day]
>     return max(seen)[1] if seen else None
> ```

## Step 4: Unusual, compared with what?

A net of +30 % is ordinary for one market and extreme for another. The page therefore compares with the group's own last twelve months:

$$ z = \frac{\text{net now} - \text{average of the last year}}{\text{spread of the last year}} $$

Above 1.5 or below −1.5 the page calls it unusual. The table of all markets is sorted by it.

> [!example] In the app: COT ALL
> The *Show me* button opens the Terminal tab, runs `COT ALL` and outlines the part described here.
>
> **All markets at once.** The most unusual first. Click one for its history.

## Step 5: What we tested

The questions were written down before loading: the four coins with a report, daily candles of three years to 25 December 2026, each coin with its own report, bought or sold at the opening after the report was public and held five days.

| Coin | Condition | Cases | Difference to any moment | Chance does this | Unseen part, after costs |
|---|---|---|---|---|---|
| BTC | funds unusually long | 44 | −0.842 % | 28 in 100 | −1.769 % |
| BTC | funds unusually short | 28 | −0.809 % | 42 in 100 | – |
| BTC | funds added over 5 points | 29 | −0.255 % | 80 in 100 | −0.759 % |
| BTC | funds took off over 5 points | 30 | +0.416 % | 63 in 100 | −0.758 % |
| ETH | funds unusually long | 27 | −0.405 % | 75 in 100 | −0.165 % |
| ETH | funds unusually short | 20 | +1.270 % | 48 in 100 | – |
| ETH | funds added over 5 points | 75 | −0.343 % | 66 in 100 | −0.565 % |
| ETH | funds took off over 5 points | 69 | +1.150 % | 14 in 100 | +2.185 % |
| SOL | funds unusually long | 14 | −0.234 % | 95 in 100 | −0.988 % |
| SOL | funds unusually short | 2 | +1.872 % | 67 in 100 | +0.977 % |
| SOL | funds added over 5 points | 22 | −0.358 % | 83 in 100 | −0.722 % |
| SOL | funds took off over 5 points | 23 | +4.462 % | 1 in 100 | +3.472 % |
| XRP | funds unusually long | 25 | −1.147 % | 48 in 100 | −2.798 % |
| XRP | funds unusually short | 0 | – | – | – |
| XRP | funds added over 5 points | 20 | +0.978 % | 67 in 100 | −0.374 % |
| XRP | funds took off over 5 points | 20 | +0.398 % | 86 in 100 | −0.679 % |

A case is a day on which the condition was true; after a case, no new one begins while its five days still run. The reports of Solana and XRP begin in July 2025.

**Nothing passed.** Most rows have too few cases to say anything, and the app says so itself. One row looks wonderful: after the funds in Solana took off more than 5 points, the price did 4.5 % better than usual in five days, which chance reaches only about 1 time in 100. Look at what it rests on: **14 reports**, of one coin, in less than a year and a half. We also asked 16 questions, and with that many, one result this rare turns up by luck about one time in six. The same condition was positive for the other three coins too, but none of them clearly, and coins that move together are not four witnesses. Write it down and test it again in a year. It is not worth money today.

## Step 6: How to use it

1. As a **background**: who would be hurt by a sharp move, and is anybody left to add to the trend?
2. As a **filter**, tested like any other: "only while the funds are not unusually long".
3. Not as a timing signal. A report every few days cannot say at what hour.

> [!warning] Careful
> With one report a week, three years are about 150 reports, and unusual ones come in streaks of several weeks. A handful of such streaks decides the whole result. That is far too little to be sure of anything.

## Step 7: Questions to check yourself

1. Funds are 4,000 contracts long and 10,000 short, with 30,000 open. What is their net in percent?
2. The positions are of Tuesday 10 March. From when may a test use them?
3. Why can the funds be very short Bitcoin futures although they expect nothing to fall?

> [!info] Answers
> 1. (4,000 − 10,000) / 30,000 = **−20 %**.
> 2. From Friday 13 March after 15:30 New York time (later if a holiday or a disruption delayed it).
> 3. Because they hold the coin itself against the future and earn the difference in price.

## Step 8: In short

- The CFTC publishes, days later, how long or short funds, institutions, dealers or producers and small traders are.
- A net position is long minus short in percent of all open contracts. All groups together make zero.
- A large short of funds is often one half of a carry trade, not a forecast.
- A test may use a report only from the day it was published. Unusual reports are few, so results are uncertain.

## Check yourself

**1. The report shows the positions of a Tuesday. From when may a test use it?**

- A. From that Tuesday's close
- B. From the next morning
- C. From its publication, usually the Friday afternoon, later after holidays or disruptions

> [!success]- Answer
> **C. From its publication, usually the Friday afternoon, later after holidays or disruptions** Using it earlier reads the future.

**2. Funds are very short Bitcoin futures. What can that mean besides "they expect a fall"?**

- A. They hold Bitcoin against it and earn the difference between future and coin
- B. They have run out of money
- C. The exchange forces them to

> [!success]- Answer
> **A. They hold Bitcoin against it and earn the difference between future and coin** That is the carry trade. Its profit does not depend on the direction.

**3. A net of +30 % is found in two markets. Is it equally unusual in both?**

- A. Yes, percent are percent
- B. No: it must be compared with what is usual for that group in that market
- C. Only if the open interest is the same

> [!success]- Answer
> **B. No: it must be compared with what is usual for that group in that market** The page measures it in spreads of the group's own last year.

**4. Why can a test of weekly reports rarely be sure of anything?**

- A. The reports are often wrong
- B. The regulator changes old reports every month
- C. There are few reports and unusual ones come in streaks, so there are only a handful of independent cases

> [!success]- Answer
> **C. There are few reports and unusual ones come in streaks, so there are only a handful of independent cases** A few streaks decide the whole result.

---

Up: [[Academy Index]] · Previous: [[AC E1.9 Another market as a condition|Another market as a condition]] · Next: [[AC E1.11 Spot and contract|Spot and contract]]
