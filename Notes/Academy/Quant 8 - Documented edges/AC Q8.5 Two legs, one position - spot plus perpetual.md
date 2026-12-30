---
tags: [academy, lesson]
lesson: q-two-legs
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q8-05-two-legs.lesson
---

# Q8.5 Two legs, one position: spot plus perpetual

> **In plain words:** The exact accounting of a long-spot, short-perpetual position: price, basis, funding as a cash flow, fees, the capital it ties up, when entering pays, and a rule tested on a funding history.

Up: [[Academy Index]] · Previous: [[AC Q8.4 Many small bets - ranking the top coins|Many small bets: ranking the top coins]] · Next: [[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]]

| | |
|---|---|
| Path | Quant 8 · Documented edges · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q8.5 · about the Terminal and Backtest window tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.10 Futures, basis and perpetual funding|Futures, basis and perpetual funding]] and [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.

## What you will learn

1. Keep one book for both legs
2. Equal coins, not equal dollars
3. Which capital does it need?
4. When to be in, and when not
5. Putting it together
6. The hedged trade in the app
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Keep one book for both legs

A hedged position looks strange on the screen: one leg shows a large gain, the other a large loss, and both numbers are useless on their own. Keep **one** book with four lines:

| Line | Long $q$ coins spot, short $q$ perpetual |
|---|---|
| Spot | $q\,(S_t - S_0)$ |
| Perpetual | $-q\,(P_t - P_0)$ |
| Funding | $+\sum_i q\,M_i\,f_i$, received by the short when $f_i > 0$ |
| Fees | $-\text{fee} \times q\,(S_0 + P_0 + S_t + P_t)$ |

$S$ is the spot price, $P$ the perpetual's price, $M_i$ the mark price at funding time $i$ and $f_i$ the rate. Funding is a **cash flow**: it is paid on the position's value at that moment, so the same rate pays more after a rise.

Adding the first two lines gives

$$ q\left[(P_0 - S_0) - (P_t - S_t)\right] $$

The price itself has vanished. What is left is the change of the **basis** $P - S$: you gain when the perpetual was more expensive at the start than at the end.

> [!example] Exercise: The book of a hedged position
> Write `two_leg_pnl(spot, perp, funding, q, fee)`. `spot` and `perp` are arrays of prices at the funding times, starting with the entry (index 0) and ending with the exit. `funding[i]` is the rate paid at time `i` for `i ≥ 1` (ignore `funding[0]`: you have just opened). Use `perp` as the mark price. Return a dictionary with `spot`, `perp`, `funding`, `fees` (a negative number) and `total`.
>
> Start from:
> ```python
> import numpy as np
>
> def two_leg_pnl(spot, perp, funding, q, fee):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def two_leg_pnl(spot, perp, funding, q, fee):
>     s, p, f = (np.asarray(x, dtype=float) for x in (spot, perp, funding))
>     out = {
>         "spot": float(q * (s[-1] - s[0])),
>         "perp": float(-q * (p[-1] - p[0])),
>         "funding": float(q * np.sum(p[1:] * f[1:])),
>         "fees": float(-fee * q * (s[0] + p[0] + s[-1] + p[-1])),
>     }
>     out["total"] = sum(out.values())
>     return out
> ```

## Step 2: Equal coins, not equal dollars

Hedge the same number of **coins** on both sides. Then the position needs no adjustment when the price moves, because both legs change by the same amount.

Two things can spoil it:

- **Rounding.** The perpetual trades in fixed steps, for example 0.001 BTC. The difference is a small open position.
- **Fees taken in coins.** On many exchanges a spot purchase of 1 BTC leaves you with 0.999 BTC. Short 0.999, not 1.

## Step 3: Which capital does it need?

The position is worth $N$ on each side. You pay the full $N$ for the coins, plus a margin $N/L$ for the short. The return on the money you tied up is

$$ r_\text{capital} = \frac{r_\text{funding}}{1 + 1/L} $$

With funding of 8 % a year and twofold leverage on the short leg, you earn $8/1.5 = 5.3\%$ on your money. At tenfold leverage it would be 7.3 %, and lesson [[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]] shows why you do not want that.

Compare the result with what the same cash earns without any of these risks. If short-term government bills pay 3 %, the reward for exchange risk, liquidation risk and work is 2.3 %, not 5.3 %.

> [!example] Exercise: What is left for the risk
> Write `capital_return(funding_year, leverage, fee, days)`: the yearly return on the capital tied up. Funding earned is `funding_year × days / 365` on the notional, costs are `4 × fee` on the notional, capital is `1 + 1/leverage` per unit of notional, and the result is scaled to a year with `365 / days`. Then write `hold_days(funding_year, leverage, fee, cash_rate)`: the smallest whole number of days for which this return is at least `cash_rate` (return `None` if there is none within 3,650 days).
>
> Start from:
> ```python
> def capital_return(funding_year, leverage, fee, days):
>     raise NotImplementedError("Replace this line with your code")
>
> def hold_days(funding_year, leverage, fee, cash_rate):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def capital_return(funding_year, leverage, fee, days):
>     earned = funding_year * days / 365 - 4 * fee
>     return earned / (1 + 1 / leverage) * 365 / days
>
> def hold_days(funding_year, leverage, fee, cash_rate):
>     for days in range(1, 3651):
>         if capital_return(funding_year, leverage, fee, days) >= cash_rate:
>             return days
>     return None
> ```

> [!question] Practice: Days until a carry trade has paid its costs
> In the app this gives a new task with new numbers each time.

## Step 4: When to be in, and when not

Funding is persistent: a high rate today usually means an above-average rate tomorrow. That allows a simple rule with two thresholds, so that you do not pay four fees for every small wobble:

- **Enter** when the average funding of the last $n$ periods is above `enter`.
- **Leave** when it falls below `leave`, with `leave < enter`.

The decision uses funding up to period $i$; the first payment you receive is the one at $i + 1$.

> [!example] Exercise: A rule with two thresholds
> Write `carry_rule(rates, n, enter, leave, fee)`. Walk through the periods. At the end of period `i` (for `i ≥ n - 1`), compute the mean of `rates[i-n+1 … i]`. If you are out and the mean is above `enter`, go in; if you are in and it is below `leave`, go out. While you are in **after** the decision at `i`, you receive `rates[i+1]`. Each change costs `2 × fee` (two legs). If you are still in at the end, add the cost of closing. Return `(net, count)`: the net result per unit of notional and the number of payments received.
>
> Start from:
> ```python
> import numpy as np
>
> def carry_rule(rates, n, enter, leave, fee):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def carry_rule(rates, n, enter, leave, fee):
>     r = np.asarray(rates, dtype=float)
>     inside, net, count = False, 0.0, 0
>     for i in range(n - 1, len(r)):
>         m = r[i - n + 1: i + 1].mean()
>         if not inside and m > enter:
>             inside, net = True, net - 2 * fee
>         elif inside and m < leave:
>             inside, net = False, net - 2 * fee
>         if inside and i + 1 < len(r):
>             net += r[i + 1]
>             count += 1
>     if inside:
>         net -= 2 * fee
>     return float(net), count
> ```

## Step 5: Putting it together

**Worked example.** You hold 0.5 BTC spot and short 0.5 BTC perpetual, opened at 60,000 (spot) and 60,030 (perpetual). Over 30 days the price rises to 66,000 and the basis is zero at the end. Funding averages 0.008 % per 8 hours, on an average mark price of 63,000. Fees are 0.05 %.

| Line | Amount |
|---|---|
| Spot | $0.5 \times 6{,}000 = +3{,}000$ |
| Perpetual | $-0.5 \times 5{,}970 = -2{,}985$ |
| Funding | $0.5 \times 63{,}000 \times 0.00008 \times 90 = +226.80$ |
| Fees | $-0.0005 \times 0.5 \times 252{,}030 = -63.01$ |
| **Total** | **+178.79** |

That is 0.6 % of 30,000 in a month, on about 45,000 of capital with twofold leverage: 0.4 % a month, or 4.8 % a year. Meanwhile the short leg lost almost 3,000, which had to be there as margin.

## Step 6: The hedged trade in the app

- On the desktop, `FUND` shows the funding history of a coin and `GP` its price ([[AC 2.8 The terminal's functions|The terminal's functions]]).
- The Builder and the Signal lab can **use** funding as a signal ([[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]).
- The **Backtest** window runs the hedged trade of this lesson: switch to **Spot + perpetual**. Its part **One market** tests a single position and does not book funding.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **Coin and rule.** Hold the pair all the time, or only while the funding of the last days is high enough. The decision is made once a day, from payments that are already known.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **Margin of the short.** The leverage splits your capital between coins and margin. Refill says when coins are sold to save the short. Lesson [[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]] explains both.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **Run.** The result shows funding, the price of both legs together, costs and liquidations as separate sums. If the price of both legs is far from zero, the hedge did not hold.

Each leg uses the prices of its own market, so a gap between spot and perpetual costs or earns money, just as it would for you. The forced closing is tested with the highest **mark** price of every hour.

Two more costs do not show up in any formula: the risk that one exchange fails while the other leg runs on ([[AC 7.8 When the exchange is the risk|When the exchange is the risk]]), and tax rules that can put the two legs into different boxes ([[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]]).

## Step 7: Work it by hand

1. Spot rises from 100 to 130, the perpetual from 100.5 to 130.2. What do the two legs earn together, per coin?
2. 10,000 notional, funding 0.01 % every 8 hours for 10 days, fees 0.04 % per trade. Net result?
3. Funding 12 % a year, threefold leverage. Return on capital before fees?
4. You buy 2 ETH and the exchange keeps 0.1 % as a fee in ETH. How much do you short?

> [!info] Solutions
> 1. $+30 - 29.7 = +0.30$: the basis shrank from 0.5 to 0.2.
> 2. $10{,}000 \times 0.0001 \times 30 = 30$; fees $4 \times 4 = 16$; net 14.
> 3. $12/(1 + 1/3) = 9\%$.
> 4. 1.998 ETH.

## Check yourself

**1. Long spot and short perpetual in equal coins. What is left of a price move?**

- A. Half of it
- B. Only the change of the basis
- C. All of it

> [!success]- Answer
> **B. Only the change of the basis** The price cancels; the difference between the two prices does not.

**2. Funding is 0.01 % per period and the price has doubled since you opened. What happens to each payment in dollars?**

- A. It stays the same
- B. It has doubled
- C. It has halved

> [!success]- Answer
> **B. It has doubled** Funding is charged on the current value of the position.

**3. Why use a lower threshold for leaving than for entering?**

- A. Otherwise small wobbles around one threshold would cost fees on both legs again and again
- B. Because exits are cheaper
- C. To hold the position forever

> [!success]- Answer
> **A. Otherwise small wobbles around one threshold would cost fees on both legs again and again** The gap between the two keeps the rule from flipping back and forth.

**4. Funding is 9 % a year on the notional, the short uses twofold leverage. What is the yearly return on capital, before fees?**

- A. 9 %
- B. 6 %
- C. 18 %

> [!success]- Answer
> **B. 6 %** 9 / (1 + 1/2) = 6.

**5. In the app's two-leg test, "Price of both legs" shows −900 on 10,000 of capital. What does that tell you?**

- A. That is normal for a hedged trade
- B. The hedge did not hold: a leg was lost, or spot and perpetual drifted apart
- C. The funding was negative

> [!success]- Answer
> **B. The hedge did not hold: a leg was lost, or spot and perpetual drifted apart** Funding has its own line. With a working hedge the two price results cancel out almost completely.

---

Up: [[Academy Index]] · Previous: [[AC Q8.4 Many small bets - ranking the top coins|Many small bets: ranking the top coins]] · Next: [[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]]
