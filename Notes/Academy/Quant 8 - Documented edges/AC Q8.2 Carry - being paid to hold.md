---
tags: [academy, lesson]
lesson: q-carry
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q8-02-carry.lesson
---

# Q8.2 Carry: being paid to hold

> **In plain words:** Carry across markets and in crypto, why it pays and why it crashes, how funding carry shrank from 34 % to 3 % a year, why ranking coins by funding stopped working, and how to code and judge a carry rule.

Up: [[Academy Index]] · Previous: [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]] · Next: [[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]]

| | |
|---|---|
| Path | Quant 8 · Documented edges · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q8.2 · about the Terminal, Research window and Backtest window tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.10 Futures, basis and perpetual funding|Futures, basis and perpetual funding]] and [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. What you earn if nothing happens
2. The evidence
3. Two ways to trade it
4. Decay you can see: hedged carry
5. Decay you can see: ranked carry
6. Why a good track record proves little here
7. Build it in the app
8. Putting it together
9. Work it by hand
10. Check yourself (5 questions)

## Step 1: What you earn if nothing happens

The **carry** of a position is its return if the price stays where it is. A bond pays interest. A currency with high interest rates pays the difference. A perpetual pays funding ([[AC Q4.10 Futures, basis and perpetual funding|Futures, basis and perpetual funding]]).

$$ \text{return} = \text{carry} + \text{price change} $$

You know the first part in advance. The carry edge is the claim that the second part does not take it all back.

## Step 2: The evidence

- **Across markets.** Koijen, Moskowitz, Pedersen and Vrugt (2018) ranked assets by carry in stocks, bonds, currencies, commodities, credit and options. High carry beat low carry in every group. The Sharpe ratio was about 0.8 on average per group, and 1.2 for all together.
- **With a shared weakness.** Carry strategies that look unrelated lost together in global recessions.
- **Crypto.** Schmeling, Schrimpf and Todorov (2023) measured the gap between bitcoin futures and spot. It averaged more than 10 % a year and reached 60 % at times. High carry was followed by more liquidations and larger crashes.

Who pays? In crypto, mostly traders who want to be long with leverage. They pay the funding for it. The other side is scarce, because holding it needs capital on both legs, margin in the worst moment, and trust in an exchange. The carry is the wage for that, not a gift.

## Step 3: Two ways to trade it

| | Hedged carry | Ranked carry |
|---|---|---|
| Position | Long spot, short the perpetual of the **same** coin | Long perpetuals with low funding, short those with high funding |
| Price risk | Almost none | A lot: different coins |
| Earns | The funding of one coin | The funding difference, plus or minus the prices |
| Main danger | Margin and exchange ([[AC Q8.6 A margin and liquidation simulator\|A margin and liquidation simulator]], [[AC 7.8 When the exchange is the risk\|When the exchange is the risk]]) | A crowded short is squeezed, or a cheap long collapses |

## Step 4: Decay you can see: hedged carry

This is the funding which the short side of BTC and ETH received, half each, before costs:

| Year | Funding per year | Days below zero |
|---|---|---|
| 2020 | +22.3 % | 6 % |
| 2021 | +34.1 % | 6 % |
| 2022 | +2.5 % | 27 % |
| 2023 | +8.1 % | 5 % |
| 2024 | +12.4 % | 5 % |
| 2025 | +5.0 % | 5 % |
| 2026 (to mid-December) | +2.8 % | 24 % |

In 2021 the trade paid more than most traders ever earn. In 2026 it paid about as much as a savings account may, before costs, and on capital for two legs ([[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]]).

The pattern has a plausible reason. The trade became easy: spot funds, large firms and products built on exactly this yield now supply the other side. It also moves with the mood of the market, since traders pay for leverage when prices run. So part of the fall is decay and part is the cycle, and nobody can separate the two from seven numbers.

> [!example] Exercise: Funding as a yearly rate
> Write `carry_table(years, daily)`: `years[i]` is the year of day `i`, and `daily[i]` is the funding of that day (the sum of its payments). Return a dictionary from each year to a pair: the mean daily funding times 365, and the share of days below zero.
>
> Start from:
> ```python
> import numpy as np
>
> def carry_table(years, daily):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def carry_table(years, daily):
>     y, d = np.asarray(years), np.asarray(daily, dtype=float)
>     return {int(k): (float(d[y == k].mean() * 365), float((d[y == k] < 0).mean())) for k in np.unique(y)}
> ```

## Step 5: Decay you can see: ranked carry

The second version was also fixed before we looked: the **40 largest** coins each week, ranked by the funding of the last 7 days. Long the 8 lowest, short the 8 highest, half of the capital on each side, rebalanced on Sundays, 0.05 % cost. Percent of capital:

| Year | Price | Funding | Costs | **Net** | Sharpe | Worst week |
|---|---|---|---|---|---|---|
| 2021 | +83.0 | +21.4 | −3.0 | **+101.4** | 2.80 | −5.9 |
| 2022 | −11.5 | +17.1 | −2.6 | **+2.9** | 0.12 | −7.0 |
| 2023 | +6.6 | +28.2 | −2.7 | **+32.0** | 1.10 | −20.1 |
| 2024 | +38.7 | +10.9 | −2.8 | **+46.8** | 1.75 | −8.3 |
| 2025 | −23.9 | +29.4 | −2.8 | **+2.8** | 0.09 | −10.5 |
| 2026 (to mid-December) | −140.2 | +101.7 | −2.6 | **−41.1** | −0.73 | −21.5 |

All 311 weeks: Sharpe 0.67, $t = 1.63$, deepest fall 52 %. Below the bar of 2.39: **not proven**.

Look at the 2026 line. The funding alone brought in 102 %, more than ever. The prices took away 140 %. The coins with the most negative funding were small ones in the middle of a wild run, with traders paying enormous rates to stay short. You were paid up to several percent a day to hold them, and then they fell by 80 or 90 % within a week. The high carry was the warning.

The first half had a Sharpe ratio of 1.96, the second −0.14. With the test from lesson [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]], $z = -2.6$. Here the change is larger than noise usually produces. This edge, in this form, changed.

> [!example] Exercise: Price and funding together
> Write `carry_return(score, price_move, paid, k)`: all arrays have one entry per coin. `score` is the past funding, `price_move` the return of the next week and `paid` the sum of the funding rates of the next week. Give the `k` coins with the **lowest** score a weight of `+0.5/k`, the `k` **highest** `-0.5/k`. Return a pair `(price_part, funding_part)`. Remember that a long position **pays** positive funding.
>
> Start from:
> ```python
> import numpy as np
>
> def carry_return(score, price_move, paid, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def carry_return(score, price_move, paid, k):
>     order = np.argsort(np.asarray(score, dtype=float), kind="stable")
>     w = np.zeros(len(order))
>     w[order[:k]] = 0.5 / k
>     w[order[-k:]] = -0.5 / k
>     return float(w @ np.asarray(price_move, dtype=float)), float(-(w @ np.asarray(paid, dtype=float)))
> ```

## Step 6: Why a good track record proves little here

Trend loses a little often and wins a lot rarely. Carry is the other way round: many small gains, then one large loss. So its record looks best just before the loss.

Suppose a carry strategy earns 1 % a month with 1 % volatility, and in 2 % of all months it loses 25 %.

- In a sample **without** such a month, the yearly Sharpe ratio is about 3.5.
- With the bad months included, the true value is about 0.4.
- The chance of seeing no bad month in three years is $0.98^{36} = 48\,\%$.

Half of all honest three-year records of this strategy would look brilliant.

> [!example] Exercise: The Sharpe ratio you see and the one you have
> A month returns `mu` (with standard deviation `sd`), except with probability `p`, when it returns exactly `-loss`. Write `true_sharpe(mu, sd, p, loss)`: the yearly Sharpe ratio (mean over standard deviation of one month, times $\sqrt{12}$), using $\text{Var} = E[x^2] - E[x]^2$. Write `clean_chance(p, months)`: the chance of a record without any crash.
>
> Start from:
> ```python
> import math
>
> def true_sharpe(mu, sd, p, loss):
>     raise NotImplementedError("Replace this line with your code")
>
> def clean_chance(p, months):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def true_sharpe(mu, sd, p, loss):
>     mean = (1 - p) * mu - p * loss
>     second = (1 - p) * (sd ** 2 + mu ** 2) + p * loss ** 2
>     return mean / math.sqrt(second - mean ** 2) * math.sqrt(12)
>
> def clean_chance(p, months):
>     return (1 - p) ** months
> ```

Practical consequences:

- Judge carry by its worst case, and not by its Sharpe ratio.
- Limit every single coin. In the test above, one coin was 6 % of capital.
- Very high carry is a reason to look closer, and not to buy more.

## Step 7: Build it in the app

- **See it:** `FUND` on the desktop shows the funding history of a coin, and the watchlist has a funding column ([[AC 2.8 The terminal's functions|The terminal's functions]]).
- **Test it as a signal:** in Research, choose **Funding rate (annualised %)** and look at the returns after high and low values ([[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]], [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]).
- **Hedged carry:** Backtest, part **Spot + perpetual**, with every payment and the margin of the short ([[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]]).
- **Ranked carry:** Backtest, part **Ranking of many coins**, sorted by **funding paid**.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Start with Bitcoin, held all the time, over the whole history. The table year by year shows how the income shrank.

## Step 8: Putting it together

**Worked example.** Funding on a coin is 0.03 % every 8 hours. You consider the hedged trade.

- Per year: $0.03\,\% \times 3 \times 365 = 32.9\,\%$. That is far above the 2 to 5 % of large coins in 2025 and 2026.
- First question: why? Often the perpetual has run ahead with leveraged buyers. Such rates rarely last for weeks.
- If it lasts 10 days, you receive 0.9 %. Four trades at 0.05 % cost 0.2 %. Left: 0.7 % on the notional, or 0.47 % on capital with twofold leverage.
- What can go wrong in those 10 days? A further rise of 49 % liquidates a short with twofold leverage ([[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]]). For a small coin in a mania, that is possible.

You are paid 0.47 % to carry that risk. Sometimes that is enough. Often it is not.

## Step 9: Work it by hand

1. Funding averages 0.004 % every 8 hours. What is it per year?
2. Ranked carry: the long basket has funding of −0.5 % a week, the short basket +0.3 %. With half of the capital on each side, what does the funding bring per week?
3. In the same week the long basket falls 4 % and the short basket falls 1 %. What is the total?
4. The chance of a crash month is 1 %. How likely is a clean record of five years?

> [!info] Solutions
> 1. $0.004\,\% \times 1095 = 4.4\,\%$.
> 2. $0.5 \times 0.5 + 0.5 \times 0.3 = 0.4\,\%$.
> 3. Prices: $0.5 \times (-4) + 0.5 \times 1 = -1.5\,\%$. Total $-1.1\,\%$.
> 4. $0.99^{60} = 55\,\%$.

## Check yourself

**1. What is the carry of a position?**

- A. Its best possible return
- B. Its return if the price does not change
- C. The fee for opening it

> [!success]- Answer
> **B. Its return if the price does not change** Interest, funding or the roll: known in advance, unlike the price.

**2. Ranked carry received 102 % in funding in 2026 and still lost 41 %. Why?**

- A. The costs were 100 %
- B. The prices of the coins moved against the positions by more than the funding
- C. Funding was paid out late

> [!success]- Answer
> **B. The prices of the coins moved against the positions by more than the funding** Extreme funding marked coins that then collapsed or exploded.

**3. Hedged BTC and ETH carry fell from 34 % to 3 % a year. What can you say?**

- A. It will return to 34 %
- B. More capital and a calmer mood both plausibly played a part; the numbers alone cannot separate them
- C. The exchange lowered the rates to keep the money

> [!success]- Answer
> **B. More capital and a calmer mood both plausibly played a part; the numbers alone cannot separate them** Decay and cycle are mixed together.

**4. A carry fund shows three years without a losing quarter. What do you ask first?**

- A. How to invest quickly
- B. What happens in its worst month, and whether such a month is missing from the record
- C. Which logo it has

> [!success]- Answer
> **B. What happens in its worst month, and whether such a month is missing from the record** A short record without the rare loss is common, even when the true Sharpe ratio is poor.

**5. Which risk is almost absent in hedged carry, but large in ranked carry?**

- A. The price of the coins
- B. The exchange failing
- C. Trading fees

> [!success]- Answer
> **A. The price of the coins** In the hedged trade both legs are the same coin.

---

Up: [[Academy Index]] · Previous: [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]] · Next: [[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]]
