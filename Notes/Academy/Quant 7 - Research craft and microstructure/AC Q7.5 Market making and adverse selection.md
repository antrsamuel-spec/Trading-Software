---
tags: [academy, lesson]
lesson: q-market-making
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q7-05-market-making.lesson
---

# Q7.5 Market making and adverse selection

> **In plain words:** How a liquidity provider earns the spread and loses to informed traders, the Glosten–Milgrom model of the spread, inventory and the Avellaneda–Stoikov quotes, and a simulation of the break-even point.

Up: [[Academy Index]] · Previous: [[AC Q7.4 Optimal execution|Optimal execution]] · Next: [[AC Q7.6 Backtest realism - fills and costs|Backtest realism: fills and costs]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.5 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.1 The spread, measured three ways|The spread, measured three ways]], [[AC Q7.3 The statistics of order flow|The statistics of order flow]] and [[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Market maker**: A trader who keeps both buy and sell orders waiting and earns the gap between them.
> - **Spread**: The gap between the highest bid and the lowest ask.

## What you will learn

1. Two sources of profit and loss
2. The Glosten–Milgrom spread
3. Inventory and the Avellaneda–Stoikov quotes
4. Putting it together
5. Work it by hand
6. Check yourself (5 questions)

## Step 1: Two sources of profit and loss

A market maker quotes both sides and earns the spread on every round trip. Two forces work against them:

- **Adverse selection**: some counterparties know where the price is going. A market maker who sells to an informed buyer loses when the price rises.
- **Inventory risk**: after a run of buys, the market maker is short and exposed to the price.

Lesson [[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]] described who provides liquidity. This lesson puts numbers on their problem, which is also the problem of anyone who trades with limit orders: a limit order is a small market-making position.

## Step 2: The Glosten–Milgrom spread

In the Glosten–Milgrom (1985) model, an asset is worth $V_H$ or $V_L$ with equal probability. A share $\pi$ of traders know which; the rest trade randomly. A competitive market maker sets the ask to the expected value **given that someone buys**, and the bid to the expected value given a sale. With equal priors:

$$ \text{ask} = \frac{V_H + V_L}{2} + \frac{\pi}{2}(V_H - V_L), \qquad \text{spread} = \pi\,(V_H - V_L) $$

The spread exists only because of informed trading, and it grows with the informed share and with how much they know. With $V$ either 99 or 101 and $\pi = 0.2$: ask 100.2, bid 99.8, spread 0.4.

> [!question] Practice: Glosten–Milgrom spread
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Glosten–Milgrom quotes
> Write `gm_quotes(vl, vh, pi)`: compute the probability of a buy given each value ($\pi + (1 - \pi)/2$ when the value is high, $(1 - \pi)/2$ when low), then the posterior probability of the high value given a buy and given a sell by Bayes' rule (equal priors), and return `(bid, ask)` as the expected values.
>
> Start from:
> ```python
> def gm_quotes(vl, vh, pi):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def gm_quotes(vl, vh, pi):
>     b_h, b_l = pi + (1 - pi) / 2, (1 - pi) / 2
>     p_h_buy = b_h / (b_h + b_l)
>     p_h_sell = (1 - b_h) / ((1 - b_h) + (1 - b_l))
>     ask = p_h_buy * vh + (1 - p_h_buy) * vl
>     bid = p_h_sell * vh + (1 - p_h_sell) * vl
>     return bid, ask
> ```

## Step 3: Inventory and the Avellaneda–Stoikov quotes

Avellaneda and Stoikov (2008) added inventory. A market maker holding $q$ units, with risk aversion $\gamma$, price variance $\sigma^2$ per unit time and time $\tau$ left, values the asset at a **reservation price** below the mid when long:

$$ r = s - q\,\gamma\,\sigma^2\,\tau $$

and quotes around $r$ with a total spread

$$ \delta = \gamma\sigma^2\tau + \frac{2}{\gamma}\ln\left(1 + \frac{\gamma}{k}\right) $$

where $k$ describes how fast order arrivals fall off with distance from the mid. A long market maker shades both quotes down: it sells more eagerly and buys less, pushing inventory back to zero.

> [!question] Practice: Avellaneda–Stoikov reservation price
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Avellaneda–Stoikov quotes
> Write `as_quotes(s, q, gamma, sigma2, tau, k)`: return `(bid, ask)` as $r \mp \delta/2$ from the formulas above.
>
> Start from:
> ```python
> import math
>
> def as_quotes(s, q, gamma, sigma2, tau, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def as_quotes(s, q, gamma, sigma2, tau, k):
>     r = s - q * gamma * sigma2 * tau
>     d = gamma * sigma2 * tau + 2 / gamma * math.log(1 + gamma / k)
>     return r - d / 2, r + d / 2
> ```

## Step 4: Putting it together

**Worked example.** A market maker quotes 0.05 either side of the mid. 30 % of the flow is informed and, after an informed trade, the mid moves 0.10 in that trader's favour. Per trade, the market maker earns 0.05 and loses $0.3 \times 0.10 = 0.03$ on average: a profit of 0.02. If the informed share rises to 60 %, the loss is 0.06 and the quotes lose money. The break-even half-spread is the informed share times the move: $h = \pi J$.

For your own limit orders this is the reason fills feel bad: the order is most likely to be filled exactly when someone better informed wants to trade against it.

> [!example] Exercise: A market maker's break-even
> Write `mm_pnl(rng, n, h, pi, J)`: simulate `n` trades against quotes at mid ± `h`. Each trade is informed with probability `pi` (it trades in the direction of the next mid move, which is ±`J` with equal chance) or noise (a random side, after which the mid does not move). The market maker earns `h` and then loses the mid move if it went against the position it took. Return the average profit per trade.
>
> Start from:
> ```python
> import numpy as np
>
> def mm_pnl(rng, n, h, pi, J):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def mm_pnl(rng, n, h, pi, J):
>     informed = rng.random(n) < pi
>     move = np.where(informed, J * rng.choice([-1, 1], n), 0.0)
>     trader_side = np.where(informed, np.sign(move), rng.choice([-1, 1], n))
>     mm_position = -trader_side
>     return float(np.mean(h + mm_position * move))
> ```

## Step 5: Work it by hand

1. $V$ is 98 or 102 with equal chance, and 25 % of traders are informed. What are the Glosten–Milgrom spread, bid and ask?
2. Mid 100, inventory +4, $\gamma = 0.1$, $\sigma^2 = 2$, $\tau = 1$. What is the reservation price?
3. Half-spread 0.04, informed share 20 %, informed move 0.15. Profit or loss per trade?
4. Why does a long market maker lower its ask?

> [!info] Solutions
> 1. Spread $0.25 \times 4 = 1$; bid 99.5, ask 100.5.
> 2. $100 - 4 \times 0.1 \times 2 = 99.2$.
> 3. $0.04 - 0.2 \times 0.15 = 0.01$: a small profit.
> 4. To sell more readily and reduce the inventory risk it carries.

## Check yourself

**1. In Glosten–Milgrom, why is there a spread?**

- A. Because some traders are informed, and the market maker must recover their gains from everyone
- B. Because of processing costs only
- C. Because of inventory limits

> [!success]- Answer
> **A. Because some traders are informed, and the market maker must recover their gains from everyone** With no informed traders the spread is zero.

**2. What is the Avellaneda–Stoikov reservation price for a long market maker?**

- A. Above the mid
- B. Below the mid
- C. Equal to the mid

> [!success]- Answer
> **B. Below the mid** r = s − qγσ²τ.

**3. What does inventory change in the Avellaneda–Stoikov quotes?**

- A. The width of the spread
- B. The centre of the quotes
- C. Nothing

> [!success]- Answer
> **B. The centre of the quotes** Width depends on γ, σ², τ and k.

**4. A market maker breaks even when the half-spread equals:**

- A. The informed share times the informed price move
- B. The volatility
- C. Zero

> [!success]- Answer
> **A. The informed share times the informed price move** The half-spread must cover the expected informed loss: h = πJ.

**5. Why do limit orders often fill just before the price moves against them?**

- A. Exchange fees
- B. Adverse selection: informed traders trade against them
- C. Slippage

> [!success]- Answer
> **B. Adverse selection: informed traders trade against them** A limit order is a small market-making position.

---

Up: [[Academy Index]] · Previous: [[AC Q7.4 Optimal execution|Optimal execution]] · Next: [[AC Q7.6 Backtest realism - fills and costs|Backtest realism: fills and costs]]
