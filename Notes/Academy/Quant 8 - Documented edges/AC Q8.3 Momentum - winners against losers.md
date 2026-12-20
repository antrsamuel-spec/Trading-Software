---
tags: [academy, lesson]
lesson: q-xs-momentum
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q8-03-momentum.lesson
---

# Q8.3 Momentum: winners against losers

> **In plain words:** Ranking assets by their past return, thirty years of evidence and its famous crashes, the result on Binance perpetuals, how one thin coin made half a year's profit, and how to measure and tame the hidden market bet.

Up: [[Academy Index]] · Previous: [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]] · Next: [[AC Q8.4 Many small bets - ranking the top coins|Many small bets: ranking the top coins]]

| | |
|---|---|
| Path | Quant 8 · Documented edges · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q8.3 · about the Terminal, Research and Backtest tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]] and [[AC Q5.4 Factor models and hedging|Factor models and hedging]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The other momentum
2. The evidence
3. The rule
4. What it did on Binance perpetuals
5. Look inside the number
6. The crash in the rebound
7. Build it in the app
8. Putting it together
9. Work it by hand
10. Check yourself (5 questions)

## Step 1: The other momentum

The word "momentum" has three meanings in this course:

- an **indicator** such as RSI ([[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]]);
- **time-series momentum**: one market against its own past. That is trend ([[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]]);
- **cross-sectional momentum**: markets against **each other**. That is this lesson.

You rank all coins by their past return, buy the strongest and short the weakest. If every coin falls, you still hold the ones that fell least and short the ones that fell most. The question is never "will the market rise?", only "will the strong stay stronger than the weak?".

## Step 2: The evidence

- **US stocks.** Jegadeesh and Titman (1993) bought the winners of the past 3 to 12 months and sold the losers, with data from 1965 to 1989. The version with six months of ranking and six months of holding earned about 12 % a year before costs. The effect was later found in many countries and asset classes.
- **Crypto.** Liu, Tsyvinski and Wu (2022) found that coins which had risen over the past one to four weeks kept outperforming the following week. Together with the market and the size of a coin, momentum explained most of the differences between coin returns. Their numbers are large, several percent a week before costs, and come from young and thin markets.
- **After publication.** Published stock anomalies lost more than half of their return on average (lesson [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]]).

The explanations are those of trend: slow reactions and herding. One more comes on top: money flows into funds and coins that have done well.

## Step 3: The rule

1. Universe: the $n$ largest coins **as of that day** ([[AC Q8.4 Many small bets - ranking the top coins|Many small bets: ranking the top coins]] shows how).
2. Score: the return over the last $L$ days.
3. Long the top $k$, short the bottom $k$, the same amount in each.
4. Hold for a week, then rank again.

In stocks, the last month is often left out of the score, because very short-term moves tend to reverse. Whether that helps with coins is an open question, so it would be another try for your counter.

> [!example] Exercise: A score with a gap
> Write `momentum_score(prices, day, lookback, skip)`: `prices` is an array (days × coins). Return, for each coin, the return from `day - skip - lookback` to `day - skip`. Then write `baskets(score, k)`: return two lists with the column numbers of the `k` highest scores (best first) and the `k` lowest (worst first). Coins whose score is `nan` must not be in any basket.
>
> Start from:
> ```python
> import numpy as np
>
> def momentum_score(prices, day, lookback, skip):
>     raise NotImplementedError("Replace this line with your code")
>
> def baskets(score, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def momentum_score(prices, day, lookback, skip):
>     p = np.asarray(prices, dtype=float)
>     return p[day - skip] / p[day - skip - lookback] - 1
>
> def baskets(score, k):
>     s = np.asarray(score, dtype=float)
>     order = [int(i) for i in np.argsort(s, kind="stable") if not np.isnan(s[i])]
>     return order[::-1][:k], order[:k]
> ```

## Step 4: What it did on Binance perpetuals

Fixed before we looked: the **40 largest** coins each week, ranked by the last 21 days, long the top 8, short the bottom 8, half of the capital on each side, rebalanced on Sundays, 0.05 % cost, funding included. Percent of capital:

| Year | Price | Funding | Costs | **Net** | Sharpe | Worst week |
|---|---|---|---|---|---|---|
| 2021 | +68.7 | +1.5 | −2.9 | **+67.3** | 1.09 | −30.1 |
| 2022 | +2.3 | 0.0 | −2.6 | **−0.4** | −0.01 | −12.8 |
| 2023 | −9.3 | +22.9 | −2.7 | **+10.9** | 0.42 | −7.4 |
| 2024 | +25.6 | +3.3 | −2.8 | **+26.1** | 0.98 | −7.3 |
| 2025 | +60.6 | +19.7 | −2.8 | **+77.6** | 1.67 | −9.4 |
| 2026 (to mid-December) | +23.2 | +49.4 | −2.8 | **+69.8** | 1.25 | −17.1 |

All 311 weeks: Sharpe 0.96, $t = 2.34$, deepest fall 42 %. The bar for three rules is 2.39. Momentum misses it by a hair, so the verdict is **not proven**. It would be tempting to try 28 days instead of 21 now. That would be try number four, and the bar would rise.

There is no sign of decay here: the Sharpe ratio was 0.52 in the first half and 1.36 in the second. The difference is about one standard error, so it proves no improvement either.

## Step 5: Look inside the number

A total hides where it came from. In late April 2025 the strategy was long ALPACA. The exchange had announced that it would remove the coin, and within a week its price rose more than **sixfold**. One position of 6.25 % earned about 36 % of the whole capital, almost half of that year's profit.

Could you have had it? Hardly. The coin was small and thin, in the middle of a squeeze, and about to disappear. The same happened the other way round in January 2021: DOGE, held short, quadrupled in a week and cost 20 % of capital.

So ask of every backtest: **what is left without its best trades?**

> [!example] Exercise: Remove the lucky weeks
> Write `without_best(returns, n)`: the sum of the returns after removing the `n` largest. Then write `concentration(contributions)`: given each position's contribution to the profit, return the share of the total that comes from the single largest one.
>
> Start from:
> ```python
> import numpy as np
>
> def without_best(returns, n):
>     raise NotImplementedError("Replace this line with your code")
>
> def concentration(contributions):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def without_best(returns, n):
>     r = np.sort(np.asarray(returns, dtype=float))
>     return float(r[: len(r) - n].sum())
>
> def concentration(contributions):
>     c = np.asarray(contributions, dtype=float)
>     return float(c.max() / c.sum())
> ```

Be fair when you use this. Removing only the best weeks makes every strategy look worse, also an honest one. The question is whether the profit depends on trades you could not have made.

## Step 6: The crash in the rebound

Momentum has a known way to fail. After a long fall, the losers are the most beaten-down assets, and they move the most when the market turns. If you are short them in that moment, they explode.

Daniel and Moskowitz (2016) describe the worst case. In March to May 2009, the past losers among US stocks rose **163 %**, the past winners only 8 %. A strategy that is neutral in dollars lost most of its value in three months, in a **rising** market.

The reason is a hidden bet on the market. After a fall, the winners are calm assets (low beta) and the losers wild ones (high beta). The net beta is

$$ \beta_\text{net} = \sum_i w_i\,\beta_i $$

With longs at beta 0.8 and shorts at 1.6, half of the capital each, it is $0.4 - 0.8 = -0.4$. You believe that you are neutral, and you are 40 % short the market.

> [!example] Exercise: Find and remove the hidden bet
> Write `betas(returns, market)`: for each column of `returns` (days × coins), the beta to `market`, $\text{Cov}(r_i, r_m)/\text{Var}(r_m)$. Write `hedge(weights, b)`: the weight of the market itself that brings the net beta to zero (negative means short).
>
> Start from:
> ```python
> import numpy as np
>
> def betas(returns, market):
>     raise NotImplementedError("Replace this line with your code")
>
> def hedge(weights, b):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def betas(returns, market):
>     r, m = np.asarray(returns, dtype=float), np.asarray(market, dtype=float)
>     dm = m - m.mean()
>     return (r - r.mean(axis=0)).T @ dm / (dm @ dm)
>
> def hedge(weights, b):
>     return float(-np.dot(weights, b))
> ```

Two common repairs:

- **Hedge the beta** with bitcoin, as above.
- **Less size in wild times.** Barroso and Santa-Clara (2015) scaled stock momentum by its own recent volatility, as trend does with each coin. The crashes became much smaller, and the Sharpe ratio nearly doubled in their sample.

Both are extra rules. Each needs its own lock and its own place in the count.

## Step 7: Build it in the app

The **Backtest** tab has a part for this: **Ranking of many coins**. Its starting values are a smaller version of the rule above: 30 coins, 21 days of past return, 6 per side, once a week. Lesson [[AC Q8.4 Many small bets - ranking the top coins|Many small bets: ranking the top coins]] explains the result.

> [!example] In the app: Backtest tab
> The *Show me* button opens the Backtest tab and outlines the part described here.
>
> Choose the score, the number of coins and the history, and press Run. Lock the rule first if it is the one you really mean ([[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]]).

The rest of the app helps around it:

- `MOST` in the Terminal ranks the market by its moves, `EQS` filters it, and `SECT` shows whole groups ([[AC 2.9 The whole market at a glance|The whole market at a glance]], [[AC 2.13 Finding markets with a screener|Finding markets with a screener]]).
- `CORR` shows how much the coins you picked move together.
- In Research you can test **ROC** on several coins, one at a time. This is trend and not ranking, but it shows whether the past return says anything at all.

## Step 8: Putting it together

**Worked example.** Ten coins, long the best two and short the worst two, 10,000 of capital: 2,500 in each position.

| | Position | Week | Result |
|---|---|---|---|
| Best 1 | +2,500 | +8 % | +200 |
| Best 2 | +2,500 | −2 % | −50 |
| Worst 1 | −2,500 | +3 % | −75 |
| Worst 2 | −2,500 | −5 % | +125 |

Price result +200, or 2 %. If two of the four positions change next week, you trade 5,000 to close and 5,000 to open: at 0.05 % that costs 5. The long basket has beta 1.0, the short basket 1.4: net beta $0.5 \times 1.0 - 0.5 \times 1.4 = -0.2$. A market rise of 10 % would cost about 2 %, the whole profit of this week.

## Step 9: Work it by hand

1. Longs with an average beta of 0.9 and shorts with 1.5, half of the capital each. Net beta? What does a market rise of 20 % cost?
2. A year earned 78 %, of which one position made 36 points. What is left without it?
3. Six positions per side, half of the capital each. One short rises 300 %. What does it cost?
4. You add a 7-day gap and a beta hedge to your rule and test all combinations. How many rules have you tried?

> [!info] Solutions
> 1. $0.45 - 0.75 = -0.3$; about 6 % of capital.
> 2. 42 points.
> 3. Weight $0.5/6 = 8.3\,\%$, times 3: 25 % of capital.
> 4. Four: with and without each of the two. The bar is $t = 2.50$.

## Check yourself

**1. All coins fall by 10 to 40 %. Can cross-sectional momentum make money?**

- A. No, it needs a rising market
- B. Yes, if its longs fall less than its shorts
- C. Only with leverage

> [!success]- Answer
> **B. Yes, if its longs fall less than its shorts** Only the difference between the two baskets counts.

**2. One coin that was about to be delisted made almost half of a year's profit. What do you do with that?**

- A. Trade more coins that are about to be delisted
- B. Ask whether you could really have made the trade, and look at the result without it
- C. Remove the year from the test

> [!success]- Answer
> **B. Ask whether you could really have made the trade, and look at the result without it** A backtest fills every order. The market does not.

**3. When do momentum crashes typically happen?**

- A. In calm markets
- B. In a sharp rebound after a long fall, when the beaten-down losers rise the most
- C. At the start of each year

> [!success]- Answer
> **B. In a sharp rebound after a long fall, when the beaten-down losers rise the most** You are short the assets with the highest beta at that moment.

**4. A portfolio has equal dollars long and short. Is it independent of the market?**

- A. Yes, by definition
- B. Not necessarily: the two sides can have different betas
- C. Only if it has more than 20 coins

> [!success]- Answer
> **B. Not necessarily: the two sides can have different betas** Dollar-neutral and beta-neutral are different things.

**5. Your rule reached t = 2.34 and the bar is 2.39. What now?**

- A. Change the lookback until it passes
- B. Write down "not proven", and test the same rule on new data later
- C. Lower the bar a little

> [!success]- Answer
> **B. Write down "not proven", and test the same rule on new data later** Every change is another try and raises the bar.

---

Up: [[Academy Index]] · Previous: [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]] · Next: [[AC Q8.4 Many small bets - ranking the top coins|Many small bets: ranking the top coins]]
