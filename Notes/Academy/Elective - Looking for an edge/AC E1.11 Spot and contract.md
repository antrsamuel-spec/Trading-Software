---
tags: [academy, lesson]
lesson: edge-spot
path: optional
minutes: 40
source: frontend/src/academy/lessons/e4-11-spot.lesson
---

# E1.11 Spot and contract

> **In plain words:** The coin itself and the bet on the coin are traded side by side. How far apart their prices are, who trades where, who starts the trades, what that is said to mean, and what survived our test.

Up: [[Academy Index]] · Previous: [[AC E1.10 Who holds the futures|Who holds the futures]] · Next: [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 40 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.11 · about the Terminal and Research tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **z-score**: How unusual a value is compared with its own recent past.

## What you will learn

1. Two markets for one coin
2. The gap
3. Who trades where
4. What we tested
5. What the page is good for
6. Questions to check yourself
7. In short
8. Check yourself (4 questions)

## Step 1: Two markets for one coin

On the **spot** market you buy the coin and own it. With a **perpetual contract** you own nothing: you and a seller agree to settle the difference in price, with borrowed money if you like. The contract has no end, so something must hold its price near the coin's: the **funding payment**, paid every few hours by the side that is more crowded.

The page `SPOT` puts the two next to each other.

> [!example] In the app: BTC SPOT
> The *Show me* button opens the Terminal tab, runs `BTC SPOT` and outlines the part described here.
>
> **Three numbers.** How much of all trading was done on the spot market, how much of it was started by buyers, and how far the contract is above or below the coin now.

## Step 2: The gap

$$ \text{gap} = \left(\frac{\text{contract}}{\text{spot}} - 1\right) \times 100 $$

Above zero, the contract is dearer: those who want to be long with borrowed money are more eager than those who buy the coin. Below zero, the other way round. The gap is small, usually a few hundredths of a percent, because anyone can sell the dear one and buy the cheap one.

That is why the page also gives the **z-score** of the gap for tests: not how large it is, but how unusual.

> [!question] Practice: Dear or cheap?
> In the app this gives a new task with new numbers each time.

## Step 3: Who trades where

The contract is where most of the volume is. The share of spot says whether a move is carried by people who take the coin, or mostly by bets.

> [!example] In the app: BTC SPOT
> The *Show me* button opens the Terminal tab, runs `BTC SPOT` and outlines the part described here.
>
> **Spot's share over time.** Compare it with its own usual level, not with another coin's.

You will often read that a rise "driven by spot" lasts longer than one "driven by leverage". It is a reasonable idea. An idea is not a result.

![[fig-spot-two.svg]]
*Figure: The same coin, two markets. The funding payment pulls the contract back towards spot.*

## Step 4: What we tested

Written down before loading: twelve coins, two years of hourly candles to 25 December 2026, all tested together, held for 12 hours.

| Condition | Cases | Difference to any moment | Chance does this | Unseen part, after costs |
|---|---|---|---|---|
| Contract unusually dear (z above 2) | 2,727 | +0.117 % | 10 in 100 | −0.041 % |
| Contract unusually cheap (z below −2) | 2,715 | +0.075 % | 27 in 100 | −0.107 % |
| Spot buyers above 52 % over a day | 3,702 | +0.036 % | 50 in 100 | −0.166 % |
| Spot buyers below 48 % over a day | 6,913 | −0.018 % | 61 in 100 | +0.001 % |

**Nothing passed.** All four stayed within what chance does. An unusually dear contract was followed by 0.12 % more than any moment over 12 hours; chance does that 10 times in 100, and after costs the unseen part lost. These are thousands of cases, so a large effect would have shown. If there is something in these numbers, it is smaller than the costs, or it needs more than one condition. The sentence "a rise led by spot lasts longer" was not tested here in that form, and nothing in our numbers supports it.

## Step 5: What the page is good for

- Seeing whether a rise is being paid for: a contract far above spot means a crowd that pays funding to stay.
- Seeing where the money moved: a jump of spot's share is unusual and worth a look at the news.
- Building a filter and testing it, like any other.

> [!warning] Careful
> Volume can be traded back and forth between accounts to look busy. Binance is a large exchange, but no public figure proves that every trade was between two strangers.

> [!example] Exercise: How unusual is the gap
> Write `gap(contract, spot)`: the gap in percent for each candle. Then `unusual(values, n)`: for each place from the `n`-th value on, how many spreads the value is from the average of the last `n` values (the value itself included); before that, `None`. Use the spread of a whole group (divide by `n`).
>
> Start from:
> ```python
> def gap(contract, spot):
>     raise NotImplementedError("Replace this line with your code")
>
> def unusual(values, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def gap(contract, spot):
>     return [(c / s - 1) * 100 for c, s in zip(contract, spot)]
>
> def unusual(values, n):
>     out = []
>     for i in range(len(values)):
>         if i < n - 1:
>             out.append(None)
>             continue
>         last = values[i - n + 1:i + 1]
>         mean = sum(last) / n
>         spread = (sum((v - mean) ** 2 for v in last) / n) ** 0.5
>         out.append((values[i] - mean) / spread if spread else None)
>     return out
> ```

## Step 6: Questions to check yourself

1. The contract is at 101.5, the coin at 100. What is the gap, and who pays funding?
2. A coin's spot share is 30 % today. Is that a lot?
3. Why is the gap usually so small?

> [!info] Answers
> 1. **+1.5 %**; the buyers of the contract (longs) pay the sellers.
> 2. It depends on what is usual for that coin. For one it is calm, for another a jump.
> 3. Because whoever sees it can sell the dear one, buy the cheap one and wait for the funding and the gap to pay: that trading closes the gap.

## Step 7: In short

- On spot you own the coin; a perpetual contract is a bet on its price, held near it by the funding payment.
- The gap between the two is small, and what matters is how unusual it is.
- Spot's share of trading and the share started by buyers describe **who** is active, not what comes next.
- Whether any of it says something about the future has to be tested, like every idea.

## Check yourself

**1. The contract is above spot and funding is paid. Who pays whom?**

- A. Holders of longs pay holders of shorts
- B. Holders of shorts pay holders of longs
- C. Both pay the exchange

> [!success]- Answer
> **A. Holders of longs pay holders of shorts** Funding is paid by the crowded side, which pulls the contract towards the coin.

**2. Why is the gap between contract and coin usually only hundredths of a percent?**

- A. The exchange forbids larger gaps
- B. Selling the dear one and buying the cheap one earns money, and that trading closes it
- C. Nobody trades the spot market

> [!success]- Answer
> **B. Selling the dear one and buying the cheap one earns money, and that trading closes it** The people who trade the difference keep it small.

**3. Spot's share of trading in a coin jumps far above its usual level. What do you know?**

- A. The price will rise
- B. Borrowed money has left the market for good
- C. More of the trading than usual was in the coin itself; why, and what follows, is open

> [!success]- Answer
> **C. More of the trading than usual was in the coin itself; why, and what follows, is open** A share describes what happened. It is not a forecast.

**4. Which of these can the page `SPOT` not show?**

- A. Whether two traders only traded with each other to look busy
- B. How far the contract is above the coin
- C. What part of spot trading was started by buyers

> [!success]- Answer
> **A. Whether two traders only traded with each other to look busy** Volume is what the exchange reports. No public figure proves who was on the other side.

---

Up: [[Academy Index]] · Previous: [[AC E1.10 Who holds the futures|Who holds the futures]] · Next: [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]
