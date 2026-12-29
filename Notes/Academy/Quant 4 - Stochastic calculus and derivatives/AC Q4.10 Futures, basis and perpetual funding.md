---
tags: [academy, lesson]
lesson: q-futures-perps
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q4-10-futures-perps.lesson
---

# Q4.10 Futures, basis and perpetual funding

> **In plain words:** The no-arbitrage price of a future, the basis and its annualised yield, cash-and-carry trades, how perpetual futures are anchored to spot by funding payments, and the risks of carry trades.

Up: [[Academy Index]] · Previous: [[AC Q4.9 Monte Carlo pricing and variance reduction|Monte Carlo pricing and variance reduction]] · Next: [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.10 · about the Chart window and Backtest window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]] and [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.
> - **Premium**: The price paid for an option.

## What you will learn

1. The fair price of a future
2. The basis
3. Perpetual futures
4. The funding carry trade
5. What can go wrong
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: The fair price of a future

A **future** is an agreement to trade an asset at a fixed price on a later date. By the same no-arbitrage logic as put–call parity (lesson [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]]), its fair price follows from the cost of buying the asset now and holding it:

$$ F_0 = S_0\,e^{(r - y)T} $$

where $r$ is the interest rate (the cost of financing the purchase) and $y$ is any yield the asset pays (staking rewards, dividends). This is the **cost of carry** model. If $F_0$ were higher, you could buy spot, sell the future and lock in the difference; if lower, the reverse.

## Step 2: The basis

The **basis** is the gap between future and spot, usually quoted as an **annualised** yield:

$$ \text{basis yield} = \frac{F_0 / S_0 - 1}{T} \quad\text{or, continuously,}\quad \frac{\ln(F_0/S_0)}{T} $$

In crypto, quarterly futures often trade with a basis well above interest rates, 10 % to 30 % a year in strong bull markets: demand for leveraged long exposure pays a premium. A **cash-and-carry** trade buys spot, sells the future, and earns the basis at expiry, with no exposure to the price if both legs are held.

> [!example] Exercise: The annualised basis
> Write `basis_yield(future, spot, days)`: the simple annualised basis $(F/S - 1) \times 365/\text{days}$. Then write `fair_future(spot, r, y, days)`: the cost-of-carry price with continuous rates over `days / 365` years.
>
> Start from:
> ```python
> import math
>
> def basis_yield(future, spot, days):
>     raise NotImplementedError("Replace this line with your code")
>
> def fair_future(spot, r, y, days):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def basis_yield(future, spot, days):
>     return (future / spot - 1) * 365 / days
>
> def fair_future(spot, r, y, days):
>     return spot * math.exp((r - y) * days / 365)
> ```

## Step 3: Perpetual futures

A **perpetual** future never expires, so nothing forces its price to converge to spot. Exchanges anchor it with **funding**: every few hours (8 hours on many venues), longs pay shorts, or shorts pay longs, an amount proportional to the position:

$$ \text{payment} = \text{position value} \times \text{funding rate} $$

The funding rate rises when the perpetual trades above spot (too many leveraged longs) and turns negative when it trades below. Paying funding makes holding the expensive side costly, pushing the perpetual back towards spot.

Funding is quoted per period, so it looks small. Annualised, it is not: 0.01 % every 8 hours is $0.01\% \times 3 \times 365 \approx 11\%$ a year, and in euphoric markets rates of 0.1 % per 8 hours (110 % a year) have occurred. The positioning lesson [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]] uses funding as a sentiment signal.

> [!question] Practice: Annualise a funding rate
> In the app this gives a new task with new numbers each time.

## Step 4: The funding carry trade

Long spot, short an equal value of the perpetual: the price exposure cancels, and while funding is positive, the short perpetual receives it. This **basis** or **funding carry** trade is how much of crypto's "market-neutral yield" is produced.

> [!example] Exercise: Funding carry
> Write `funding_carry(rates, notional)`: given an array of funding rates per period (positive means longs pay shorts), return the cumulative profit of a position that is long spot and short the perpetual for `notional`, period by period (a numpy array). Then write `annualised(rates, periods_per_day=3)`: the mean rate per period times periods per year.
>
> Start from:
> ```python
> import numpy as np
>
> def funding_carry(rates, notional):
>     raise NotImplementedError("Replace this line with your code")
>
> def annualised(rates, periods_per_day=3):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def funding_carry(rates, notional):
>     return np.cumsum(np.asarray(rates, dtype=float) * notional)
>
> def annualised(rates, periods_per_day=3):
>     return float(np.mean(rates) * periods_per_day * 365)
> ```

## Step 5: What can go wrong

Carry trades look riskless and are not:

- **Funding flips.** In a sell-off funding turns negative, and the short perpetual starts paying.
- **Liquidation of one leg.** The short perpetual is margined. In a sharp rally it can be liquidated (lesson [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]) while the spot leg is still held, leaving a naked long at the top.
- **Exchange and custody risk.** The two legs often sit on different venues; one can fail or freeze withdrawals.
- **Basis risk.** Before expiry the basis can widen, showing a large mark-to-market loss on a trade that is fine at expiry, which matters if margin is tight.

The returns of carry trades look like those of short options (lesson [[AC Q4.7 Delta hedging in practice|Delta hedging in practice]]): many small gains, and occasional large losses.

## Step 6: Putting it together

**Worked example.** Spot is 100 and the 3-month future trades at 102. The annualised basis is $2\% \times 4 = 8\%$ (or $4\ln 1.02 = 7.9\%$ continuously compounded).

A perpetual pays funding instead. At 0.01 % every 8 hours, that is $0.03\% \times 365 = 10.95\%$ a year (simple). A cash-and-carry position, long spot and short the perpetual, collects that funding while staying roughly price-neutral. Fees come first: with 0.05 % per trade on two legs, opening and closing costs $4 \times 0.05\% = 0.2\%$, about a week of that funding.

Funding is not fixed. It can turn negative within days, and the short leg can be liquidated in a spike if it is not well funded.

> [!example] Exercise: Carry after costs
> Write `carry_pnl(notional, funding_rates, fee_rate)`: the profit of a long-spot, short-perpetual position held through the given funding periods (the short receives `notional * rate` each period, pays when the rate is negative), minus fees for opening and closing both legs ($4 \times$ `fee_rate` $\times$ `notional`).
>
> Start from:
> ```python
> import numpy as np
>
> def carry_pnl(notional, funding_rates, fee_rate):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def carry_pnl(notional, funding_rates, fee_rate):
>     return float(notional * np.sum(funding_rates) - 4 * fee_rate * notional)
> ```

## Step 7: Work it by hand

1. Spot 100, 3-month future 102. What is the annualised basis (simple)?
2. Funding of 0.01 % every 8 hours: what is it per year?
3. 10,000 notional held 30 days at that rate, 0.05 % fees per trade on both legs, in and out. What is the net result?
4. Name two ways the carry trade can lose money.

> [!info] Solutions
> 1. $2\% \times 4 = 8\%$.
> 2. $0.03\% \times 365 = 10.95\%$.
> 3. Funding $10{,}000 \times 0.0001 \times 90 = 90$; fees $4 \times 5 = 20$; net 70.
> 4. Funding turns negative; the short leg is liquidated in a price spike; the exchange fails or freezes withdrawals; the perpetual's price drifts from spot at the moment you close.

## Check yourself

**1. Spot 100, 5 % rate, no yield, one year. What is the fair future price (continuous compounding)?**

- A. About 105.13
- B. 100
- C. 95

> [!success]- Answer
> **A. About 105.13** 100 × e^0.05.

**2. A 90-day future trades 3 % above spot. What is the annualised basis, roughly?**

- A. 3 %
- B. About 12 %
- C. 30 %

> [!success]- Answer
> **B. About 12 %** 3 % × 365 / 90 ≈ 12.2 %.

**3. Funding is positive. Who pays whom?**

- A. Longs pay shorts
- B. Shorts pay longs
- C. Nobody pays

> [!success]- Answer
> **A. Longs pay shorts** Positive funding means the perpetual trades rich; longs pay.

**4. Funding of 0.03 % every 8 hours, annualised?**

- A. 0.09 %
- B. About 33 %
- C. 3 %

> [!success]- Answer
> **B. About 33 %** 0.0003 × 3 × 365 ≈ 0.33.

**5. Why is a long-spot, short-perpetual carry trade not riskless?**

- A. It has full price exposure
- B. Funding can flip, the short leg can be liquidated, and venues can fail
- C. Funding is always negative

> [!success]- Answer
> **B. Funding can flip, the short leg can be liquidated, and venues can fail** The price risk cancels, other risks remain.

---

Up: [[Academy Index]] · Previous: [[AC Q4.9 Monte Carlo pricing and variance reduction|Monte Carlo pricing and variance reduction]] · Next: [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]]
