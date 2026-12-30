---
tags: [academy, lesson]
lesson: q-breadth
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q8-04-breadth.lesson
---

# Q8.4 Many small bets: ranking the top coins

> **In plain words:** Why breadth turns a weak edge into a usable one, how correlation shrinks it, and a complete cross-sectional backtest in Python: choosing coins as of each date, ranking, long and short baskets, turnover and costs.

Up: [[Academy Index]] · Previous: [[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]] · Next: [[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]]

| | |
|---|---|
| Path | Quant 8 · Documented edges · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q8.4 · about the Terminal and Backtest window tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q6.7 From predictions to profits|From predictions to profits]], [[AC Q7.8 Data pitfalls|Data pitfalls]], [[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]] and [[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]]

> [!abstract]- Words used here
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **IC**: How well a number's order matches the order of the later price changes, from −1 to +1.
> - **Perpetual**: A futures contract that never ends.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. One coin is not enough
2. How many bets are there really?
3. Which coins? The list must be as old as the test
4. From ranks to positions
5. Turnover: what the ranking costs
6. The whole backtest
7. Putting it together
8. The same test in the app
9. Work it by hand
10. Check yourself (5 questions)

## Step 1: One coin is not enough

Momentum and carry are weak on any single coin. Lesson [[AC Q6.7 From predictions to profits|From predictions to profits]] gave the reason to use them anyway, the fundamental law: the information ratio is roughly skill times the square root of the number of independent bets,

$$ IR \approx IC\,\sqrt{N_\text{bets}} $$

A signal with an IC of 0.03, traded weekly on one coin, gives $0.03\sqrt{52} = 0.22$ a year, which nobody can tell from luck. On 40 **independent** coins it would give $0.03\sqrt{2080} = 1.37$.

The word independent does all the work. Coins move together, so 40 coins are far fewer than 40 bets.

## Step 2: How many bets are there really?

If every pair of $N$ bets has correlation $\rho$, their average has variance $\frac{\sigma^2}{N}\left(1 + (N-1)\rho\right)$. That equals the variance of

$$ N_\text{eff} = \frac{N}{1 + (N-1)\rho} $$

independent bets. With $\rho = 0.6$, as when the whole market falls at once, 40 coins are worth **1.6** bets. Adding more coins barely helps: the limit is $1/\rho$.

This is why cross-sectional strategies hold a long **and** a short basket. The common market move cancels, and what remains, each coin's return relative to the others, is much less correlated. With $\rho = 0.05$, the same 40 coins are worth 13.6 bets.

Measured on the daily returns of 39 large perpetuals in the second half of 2026: the average correlation was 0.29, so they were worth about 3 bets. After subtracting the average coin it was 0.09, and they were worth 9.

> [!example] Exercise: How many bets are left
> Write `effective_bets(n, rho)` from the formula. Then write `residual_corr(returns)`: given an array (days × coins), subtract each day's average over the coins, and return the average pairwise correlation of what is left (the mean of the off-diagonal entries of `np.corrcoef`).
>
> Start from:
> ```python
> import numpy as np
>
> def effective_bets(n, rho):
>     raise NotImplementedError("Replace this line with your code")
>
> def residual_corr(returns):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def effective_bets(n, rho):
>     return n / (1 + (n - 1) * rho)
>
> def residual_corr(returns):
>     r = np.asarray(returns, dtype=float)
>     r = r - r.mean(axis=1, keepdims=True)
>     c = np.corrcoef(r, rowvar=False)
>     n = c.shape[0]
>     return float((c.sum() - n) / (n * (n - 1)))
> ```

## Step 3: Which coins? The list must be as old as the test

The largest mistake in this kind of test is taking **today's** top 40 and running them through the past (lesson [[AC Q7.8 Data pitfalls|Data pitfalls]]). Those coins are in the list because they survived and grew. LUNA, FTT and hundreds of others are missing, and they are exactly what a short or long basket would have held.

The right way: on every rebalance day, use only what was known that day.

1. The coin was trading then, also if it is gone today.
2. It had enough history to compute the signal.
3. It ranked in the top $n$ by the volume of the **previous** 30 days.

A coin that is delisted while you hold it is closed at its last price. It does not silently disappear.

> [!example] Exercise: The list as of that day
> Write `universe(volume, day, n, min_days)`. `volume` is an array (days × coins) of daily dollar volume, with `nan` where a coin did not trade. Return the sorted list of column numbers of the `n` coins with the highest average volume over the 30 days **ending on** `day` (rows `day-29 … day`), among coins that traded on every one of these 30 days and on at least `min_days` days up to and including `day`.
>
> Start from:
> ```python
> import numpy as np
>
> def universe(volume, day, n, min_days):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def universe(volume, day, n, min_days):
>     v = np.asarray(volume, dtype=float)
>     window = v[day - 29: day + 1]
>     ok = ~np.isnan(window).any(axis=0) & ((~np.isnan(v[: day + 1])).sum(axis=0) >= min_days)
>     score = np.where(ok, np.where(ok, window, 0).mean(axis=0), -np.inf)
>     best = [int(i) for i in np.argsort(-score)[:n] if ok[i]]
>     return sorted(best)
> ```

## Step 4: From ranks to positions

Rank the coins by the signal. Buy the top $k$, short the bottom $k$, give each the same weight, and put half of the capital on each side. The weights sum to zero, so the portfolio is **dollar-neutral**; their absolute values sum to one.

Ranks are used, and not the raw signal, because one coin that rose 400 % would otherwise take over the whole portfolio. Each coin's weight is fixed at $0.5/k$.

Dollar-neutral is not market-neutral. Many small coins move more than bitcoin on the same news. If the long basket holds wilder coins than the short basket, a market move still hits you; a beta hedge (lesson [[AC Q5.4 Factor models and hedging|Factor models and hedging]]) removes the rest.

## Step 5: Turnover: what the ranking costs

Each rebalance trades the difference between the old and the new weights. The sum of the absolute differences is the **turnover**:

$$ \text{cost} = \text{fee} \times \sum_i |w_i^\text{new} - w_i^\text{old}| $$

A complete change of all positions has a turnover of 2: you close 1 and open 1. At 0.05 % per trade and weekly rebalancing, 100 % turnover a week costs 2.6 % a year. The same turnover every **day** would cost seven times that.

> [!question] Practice: What rebalancing costs in a year
> In the app this gives a new task with new numbers each time.

## Step 6: The whole backtest

Now the complete loop: at each rebalance, rank by the past return, set the weights, hold, subtract the cost. The signal uses prices **up to** the rebalance day, and the profit comes only from the days **after** it.

> [!example] Exercise: Rank, hold, rebalance
> Write `xs_backtest(prices, lookback, hold, k, fee)`. `prices` is an array (days × coins) without gaps. Rebalance on days `lookback, lookback + hold, …` as long as `day + hold` still exists.
>
> On each rebalance day `d`: signal = `prices[d] / prices[d - lookback] - 1`; weights `+0.5/k` for the `k` highest, `-0.5/k` for the `k` lowest, 0 otherwise. Period return = sum of weight × `(prices[d + hold] / prices[d] - 1)`, minus `fee` × sum of |new weight − old weight|. For the old weights use the previous target weights (zeros at the start). Return an array with one net return per period.
>
> Start from:
> ```python
> import numpy as np
>
> def xs_backtest(prices, lookback, hold, k, fee):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def xs_backtest(prices, lookback, hold, k, fee):
>     p = np.asarray(prices, dtype=float)
>     old, out = np.zeros(p.shape[1]), []
>     for d in range(lookback, len(p) - hold, hold):
>         order = np.argsort(p[d] / p[d - lookback] - 1, kind="stable")
>         w = np.zeros(p.shape[1])
>         w[order[-k:]] = 0.5 / k
>         w[order[:k]] = -0.5 / k
>         out.append(float(w @ (p[d + hold] / p[d] - 1) - fee * np.abs(w - old).sum()))
>         old = w
>     return np.array(out)
> ```

## Step 7: Putting it together

**Worked example.** A signal has an IC of 0.03. You trade the top 40 coins weekly, with long and short baskets.

- The residual correlation is 0.05: $N_\text{eff} = 40/(1 + 39 \times 0.05) = 13.6$ bets a week.
- $IR \approx 0.03 \times \sqrt{13.6 \times 52} = 0.80$ before costs.
- Suppose that this comes with 12 % volatility: an expected return of 9.6 % a year.
- Turnover of 90 % a week at 0.05 %: $0.9 \times 0.05\% \times 52 = 2.3\%$. Net 7.3 %, so the IR falls to 0.61.
- To reach $t = 2$ you need $(2/0.61)^2 \approx 11$ years (lesson [[AC Q7.7 Research design and the research log|Research design and the research log]]).

Breadth turned something invisible into something worth a careful look. It did not turn it into a certainty.

> [!tip] Tip
> The desktop shows this kind of list live: `MOST` ranks by move and volume, `EQS` filters by your own conditions ([[AC 2.13 Finding markets with a screener|Finding markets with a screener]]). The Backtest window runs the whole test of this lesson: see the next step.

## Step 8: The same test in the app

Open **Backtest** and switch to **Ranking of many coins**.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **The score.** Past return, funding or volatility, over as many days as you choose. Only finished days are used, and the trade happens at the next opening price.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **The coins.** At every rebalancing the app picks the largest coins again, from the volume known on that day. Coins that were delisted later are part of the test.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **Run.** The first run of a period downloads the candles and funding of every coin involved. One year takes about a minute, the whole history several. Afterwards the data stay on your computer.

How to read the result:

| Number | Question it answers |
|---|---|
| $t$ against the bar | Is it more than luck, given how many rules you tried ([[AC Q8.7 Locked rules and a counter that cannot forget\|Locked rules and a counter that cannot forget]])? |
| First / second half | Did the edge live in one half only? |
| Bought and shorted coins | Which side made the money? |
| Funding, costs | Would it survive higher costs? Run it again with 0.1 % slippage |
| Market exposure (beta) | Is it secretly a bet on or against the market? |
| Which coins decided it | Does it hang on one coin? |

What it does not know: how much a thin coin can really be traded, and whether the exchange would have let you stay short.

## Step 9: Work it by hand

1. 20 coins, pairwise correlation 0.5. How many effective bets? And with 0.05?
2. Baskets of 8 coins long and 8 short, half of the capital on each side. What is the weight of one coin?
3. Weekly turnover 120 %, fee 0.05 %. Cost per year?
4. You test today's top 50 over five years. In which direction is the result of a long-only test wrong, and why?

> [!info] Solutions
> 1. $20/(1 + 19 \times 0.5) = 1.9$; $20/(1 + 19 \times 0.05) = 10.3$.
> 2. $0.5/8 = 6.25\%$.
> 3. $1.2 \times 0.05\% \times 52 = 3.12\%$.
> 4. Too good: every coin in the list survived and grew enough to be in today's top 50.

## Check yourself

**1. 40 coins with a pairwise correlation of 0.6 are worth about how many independent bets?**

- A. 40
- B. 24
- C. Between one and two

> [!success]- Answer
> **C. Between one and two** 40 / (1 + 39 × 0.6) = 1.6. The limit for any number of coins is 1 / 0.6.

**2. Why does holding a long and a short basket raise the effective breadth?**

- A. The common market move cancels, and the rest is less correlated
- B. It doubles the number of coins
- C. Shorts cost less

> [!success]- Answer
> **A. The common market move cancels, and the rest is less correlated** Relative returns share much less than raw returns.

**3. A coin in your basket is delisted in the middle of the week. The backtest should:**

- A. Remove the coin from the whole test
- B. Close it at its last price and count the result
- C. Replace it with the next coin from the start

> [!success]- Answer
> **B. Close it at its last price and count the result** Removing it would use knowledge of the future.

**4. Why rank coins, instead of weighting them by the raw signal?**

- A. Ranks are more precise
- B. One extreme coin would otherwise dominate the portfolio
- C. Raw signals cannot be computed

> [!success]- Answer
> **B. One extreme coin would otherwise dominate the portfolio** Ranks keep every position bounded.

**5. All positions are replaced in one rebalance (gross exposure 100 %). How large is the turnover?**

- A. 50 %
- B. 100 %
- C. 200 %

> [!success]- Answer
> **C. 200 %** Closing the old positions trades 100 %, opening the new ones another 100 %.

---

Up: [[Academy Index]] · Previous: [[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]] · Next: [[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]]
