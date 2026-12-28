---
tags: [academy, lesson]
lesson: expiry-map
path: optional
minutes: 28
source: frontend/src/academy/lessons/e1-2-expiry-map.lesson
---

# E2.2 Expiries and coins side by side

> **In plain words:** See which gamma ends when, what max pain means and what it does not, and compare the coins with each other.

Up: [[Academy Index]] · Previous: [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]] · Next: [[AC E2.3 The gamma field, and the replay of a day|The gamma field, and the replay of a day]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 28 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.2 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]

> [!abstract]- Words used here
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Call wall, put wall**: The strikes with the most call gamma and the most put gamma.
> - **Net gamma**: The gamma of all strikes together: what firms trade when the price moves by 1 %.

## What you will learn

1. One column for every expiry
2. What ends takes its gamma along
3. Max pain
4. The same map as a landscape
5. Coins next to each other
6. What we counted around expiries
7. Questions to check yourself
8. In short
9. Check yourself (4 questions)

## Step 1: One column for every expiry

The ladder of [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]] adds all options up. That hides something: they do not end together. `GXM` gives every expiry its own column.

> [!example] In the app: BTC GXM
> The *Show me* button opens the Terminal tab, runs `BTC GXM` and outlines the part described here.
>
> Strikes from top to bottom, expiries from left to right. The stronger the colour, the more gamma. The first column is the sum of all.

Options on coins end at **08:00 UTC**. Some end every day, more on Fridays, and the largest groups on the last Friday of a month and of a quarter.

- **Framed**: the largest number of a column.
- **CW** and **PW**: the call wall and the put wall of this expiry alone.
- **MP**: max pain, explained below.
- The lines at the bottom add up what lies above and below the price, and show the **expected move** until the end.

Click the name of an expiry to open its options.

## Step 2: What ends takes its gamma along

An option that has ended needs no hedge. After a large expiry the map looks different, although nobody traded.

> Net gamma is +40 million, and +30 million of it belongs to tomorrow's expiry. After 08:00 UTC, +10 million is left. If gamma was holding the price, three quarters of the hold is gone.

That is why traders look at the days *around* large expiries: quiet before, looser after. It is a description many people give, not a law. [[AC E2.6 The state of the market, and what could change it|The state of the market, and what could change it]] shows how to keep count.

## Step 3: Max pain

At the end, every option pays out what it is worth then. **Max pain** is the price at which all options of one expiry together pay out the least, so it hurts their buyers most.

![[fig-max-pain.svg]]
*Figure: Every price has its bill. The lowest point is max pain.*

> Open are 300 calls at 40,000, 500 calls at 44,000 and 200 puts at 44,000. At 42,000 the first calls pay 300 × 2,000 = 600,000 and the puts pay 200 × 2,000 = 400,000: together **1,000,000**. At 40,000 only the puts pay: 200 × 4,000 = **800,000**. That is the least of all prices.

> [!question] Practice: What do the options pay out?
> In the app this gives a new task with new numbers each time.

> [!warning] Careful
> Some say that sellers of options push the price to max pain. A study of US stocks (Ni, Pearson and Poteshman, 2005) did find prices ending near *a strike* a little more often on expiry days, and traced it to hedging and to some large traders nudging the price. That is about strikes in general, and the effect was small. For max pain as a target, the app's makers know of no convincing test.

## Step 4: The same map as a landscape

> [!example] In the app: BTC GXM 3D
> The *Show me* button opens the Terminal tab, runs `BTC GXM 3D` and outlines the part described here.
>
> Hills calm the price, valleys drive it. Drag to turn it; click it, then the wheel zooms.

The landscape answers one question faster than the table: does the weight lie in one expiry or in many? One steep hill at the front means that a single day matters.

## Step 5: Coins next to each other

`GXM COINS` puts all coins with options into one table. The strikes are written as distance from the price, so that Bitcoin at 50,000 and Solana at 100 fit on one scale.

> [!example] In the app: BTC GXM COINS
> The *Show me* button opens the Terminal tab, runs `BTC GXM COINS` and outlines the part described here.
>
> One column per coin. The row "Hedging firms" says at a glance where they calm the price and where they drive it.

- The colours compare the strikes **of one coin**, not the coins with each other. For that, read the row *Net gamma*.
- Bitcoin and Ether have by far the most options. In a small coin, a single large trade can turn the whole column.
- If most coins say "calm it" and one says "drive it", that one can move alone.

## Step 6: What we counted around expiries

"Quiet before the expiry, wild after it" is said often. We measured it. For each monthly expiry from 2022 to 2026 (60 of them), the size of a 24-hour window (high to low) was divided by the average of the same weekday's window in the eight weeks before. 1.00 means as usual.

| Bitcoin, window | Monthly expiry | Quarterly only | All other Fridays |
|---|---|---|---|
| 48 to 24 hours before 08:00 | 0.99 | 0.74 | 1.06 |
| The last 24 hours before | **0.88** | 0.76 | 1.12 |
| The first 24 hours after | **0.90** | 0.81 | 1.11 |
| 24 to 48 hours after | 1.07 | 0.77 | 1.10 |

Compare with the right column, not with 1.00: ordinary Fridays lie above 1 because a few wild days lift such an average. That column was added after the first look, for this reason. The last day before a monthly expiry was smaller than usual in 47 of 60 cases, before other Fridays in 118 of 200.

So the days before an expiry were indeed calmer. But the day **after** was calm too. "Looser afterwards" did not show. Ether looked alike.

> [!warning] Careful
> Monthly expiries fall at the end of a month, and December's falls between the holidays. Some of the calm may come from the calendar and not from options. The count does not separate the two.

> [!example] Exercise: Find the max pain
> Write `max_pain(calls, puts)`. `calls` and `puts` are lists of `(strike, contracts)`. At a settlement price S, a call pays `max(S - strike, 0)` and a put `max(strike - S, 0)` per contract. Return the strike (from either list) at which the total payout is smallest. If two are equal, return the lower one.
>
> Start from:
> ```python
> def max_pain(calls, puts):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def max_pain(calls, puts):
>     def bill(s):
>         return sum(n * max(s - k, 0) for k, n in calls) + sum(n * max(k - s, 0) for k, n in puts)
>     strikes = sorted({k for k, _ in calls} | {k for k, _ in puts})
>     return min(strikes, key=bill)
> ```

## Step 7: Questions to check yourself

1. Why compare with "all other Fridays" and not with 1.00?
2. Net gamma is −30M, of which −50M belongs to today's expiry. What is it after 08:00?
3. A video shows one large expiry that was followed by a 10 % move. What is missing?

> [!info] Answers
> 1. Because ordinary days also average above 1 by this measure: the comparison has to use the same ruler.
> 2. −30 − (−50) = **+20M**: from driving to calming, without a single trade.
> 3. All the other large expiries, and ordinary Fridays to compare with.

## Step 8: In short

- Ending options take their gamma with them.
- Max pain is a sum of payouts, not a known magnet.
- From 2022 to 2026 the days around monthly expiries were calmer than around other Fridays, after as well as before.

## Check yourself

**1. What happens to net gamma when a large expiry passes?**

- A. The part that belonged to it disappears
- B. It doubles
- C. It moves to the next strike

> [!success]- Answer
> **A. The part that belonged to it disappears** Ended options need no hedge any more.

**2. Open are 100 calls at 50,000 and 100 puts at 50,000. Where is max pain?**

- A. At zero
- B. At 50,000, where neither side pays
- C. At 60,000

> [!success]- Answer
> **B. At 50,000, where neither side pays** At the common strike both are worth nothing.

**3. Two columns of GXM COINS have cells of the same strong green. What does that mean?**

- A. Both coins have the same amount of gamma
- B. Each of these strikes is large for its own coin
- C. Both prices will rise

> [!success]- Answer
> **B. Each of these strikes is large for its own coin** The colours compare within one coin. The amounts are in the numbers.

**4. A video says: "Max pain is at 48,000, so the price must go there." What is missing?**

- A. The time zone
- B. A test that such a target is reached more often than other prices nearby
- C. The name of the exchange

> [!success]- Answer
> **B. A test that such a target is reached more often than other prices nearby** For strikes in general there is a small effect in stocks. For max pain as a target there is no convincing test that we know of.

---

Up: [[Academy Index]] · Previous: [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]] · Next: [[AC E2.3 The gamma field, and the replay of a day|The gamma field, and the replay of a day]]
