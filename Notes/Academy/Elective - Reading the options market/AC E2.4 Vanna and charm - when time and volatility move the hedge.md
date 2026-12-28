---
tags: [academy, lesson]
lesson: vanna-charm
path: optional
minutes: 30
source: frontend/src/academy/lessons/e1-4-vanna-charm.lesson
---

# E2.4 Vanna and charm: when time and volatility move the hedge

> **In plain words:** Two reasons why firms buy or sell although the price stands still, and a map that shows them for every price and moment ahead.

Up: [[Academy Index]] · Previous: [[AC E2.3 The gamma field, and the replay of a day|The gamma field, and the replay of a day]] · Next: [[AC E2.5 Who pays for what - option trades as they happen|Who pays for what: option trades as they happen]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 30 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.4 · about the Terminal tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]

> [!abstract]- Words used here
> - **Volatility**: How much the price moves, in either direction.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.

## What you will learn

1. Three reasons to trade
2. Charm: the clock trades too
3. Vanna: fear comes and goes
4. The map of what-if
5. What the map leaves out
6. What we counted: the relief rally
7. Count the coins yourself
8. Questions to check yourself
9. In short
10. Check yourself (5 questions)

## Step 1: Three reasons to trade

A firm that hedges holds coins, or has sold them short, so that its options no longer care about the price. The right number of coins is the **delta** of its options. Delta changes for three reasons:

| What changes | Name of the effect | What the firm does |
|---|---|---|
| The price | **Gamma** | Trades against the move or along with it |
| The volatility that options expect | **Vanna** | Buys or sells, although the price stands still |
| The time | **Charm** | Buys or sells every day, although nothing happens |

![[fig-vanna-charm.svg]]
*Figure: The same option at the same price. Only the time left, or the volatility, is different.*

## Step 2: Charm: the clock trades too

A call with a strike above the price is a hope. With a week left it may still come true, so its delta is, say, 0.30. With a day left hardly anybody believes in it: 0.08.

> A firm owns 5,000 such calls and has sold 5,000 × 0.30 = 1,500 coins short against them. A day later the delta is 0.22. It needs only 1,100 and **buys back 400 coins**. Nothing happened in the news.

> [!question] Practice: A day passes: what is bought back?
> In the app this gives a new task with new numbers each time.

For strikes *below* the price it is the other way round: a call that is already worth something becomes more certain, its delta climbs towards 1, and the firm sells more coins.

The nearer the end, the faster it goes. That is why charm matters most in the last two days before a large expiry.

## Step 3: Vanna: fear comes and goes

More volatility makes far-away strikes reachable, so their delta grows. Less volatility makes them unlikely again.

With the usual assumption (firms own the calls above the price and have sold the puts below it), both sides point the same way: when volatility **falls**, firms buy coins back. When it **rises**, they sell.

> Vanna is −9 million $ per point. After a much-feared date passes quietly, volatility falls by 4 points. (−9) × (−4) = **+36**: firms buy for about 36 million dollars.

> [!question] Practice: Volatility moves: what do firms do?
> In the app this gives a new task with new numbers each time.

This is a common explanation for the calm rise that often follows a scary date. It is a plausible story with the right sign, not a proof. Relief alone would also lift a price.

## Step 4: The map of what-if

`GRK` draws these effects over prices and time. Left of **now** is the way the price took. Right of it lies the time ahead.

> [!example] In the app: BTC GRK CHARM
> The *Show me* button opens the Terminal tab, runs `BTC GRK CHARM` and outlines the part described here.
>
> Every point asks: if the price were here at that moment, what would firms buy or sell per day, only because time passes?

- Read **upwards** at one moment: how the answer changes with the price.
- Read **to the right** at one price: what waiting does.
- Towards the expiry the colours gather around the strikes, like water around drains. Far from a strike, nothing is left to hedge.

The dashed line marks where the sign changes. The table below the map gives the same for nine prices, now and shortly before the end.

> [!example] In the app: BTC GRK LAND CHARM
> The *Show me* button opens the Terminal tab, runs `BTC GRK LAND CHARM` and outlines the part described here.
>
> The same map as a landscape. The hills and holes at the right edge are the strikes of the next expiry.

## Step 5: What the map leaves out

- **Nobody trades another option.** In reality every hour brings new ones.
- **Volatility stays as it is.** In a real crash it jumps, and vanna and gamma act together.
- **Who owns what** is still the assumption from [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]. If it is wrong, buying becomes selling.

So the map shows forces that are already loaded, not where the price will go.

> [!info] The two in one formula
> Under Black–Scholes, delta of a call is $N(d_1)$. Vanna is its change with volatility, charm its change with time:
>
> $$
> \text{vanna} = -\varphi(d_1)\,\frac{d_2}{\sigma}, \qquad \text{charm} = \varphi(d_1)\,\frac{d_2}{2T}
> $$
>
> with zero interest and $T$ counted down to the end. Both carry $\varphi(d_1)$, the bell curve around the strike, so both vanish far from it. Both change sign near the strike, where $d_2$ passes zero. The track on derivatives builds this from the start: [[AC Q4.6 The Greeks|The Greeks]].

## Step 6: What we counted: the relief rally

The story: volatility falls after a feared event, vanna makes firms buy, and the price keeps rising. From 2022 to 2026 we took the days on which the volatility index fell by **3 points or more**, and looked at what followed.

| After a drop of 3 points or more | Bitcoin (157 days) | Ether (177 days) |
|---|---|---|
| The **same** day, average | +1.34 % | +1.84 % |
| The same day, share rising | 61 % | 66 % |
| The next day, average | −0.13 % | −0.04 % |
| The next day, share rising | 49 % | 51 % |
| The next five days, average | +0.04 % (all days +0.19) | −0.46 % (all days +0.07) |

The two move together on the same day. Afterwards there was nothing. By the time you can see that volatility fell, the rise that goes with it has happened. It may be vanna or relief; either way it was no signal for the next day.

## Step 7: Count the coins yourself

> [!example] Exercise: What charm makes a firm do
> Write `hedge_trade(contracts, delta_before, delta_after)`. A firm **owns** `contracts` calls and holds a hedge of sold coins equal to contracts × delta. Return how many coins it must **buy** (positive) or **sell** (negative) when delta changes.
>
> Start from:
> ```python
> def hedge_trade(contracts, delta_before, delta_after):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def hedge_trade(contracts, delta_before, delta_after):
>     return contracts * (delta_before - delta_after)
> ```

## Step 8: Questions to check yourself

1. It is Thursday evening, an expiry tomorrow, the price well below a large call strike. Which way does charm push the firms that own those calls?
2. Volatility fell by 5 points today. What did our count say about tomorrow?
3. Why can vanna not be tested from price data alone?

> [!info] Answers
> 1. The calls' delta falls towards 0, so the firms **buy back** sold coins.
> 2. Nothing: rising and falling days were about equally common.
> 3. It depends on which options were open and who held them, and that was never published for past days.

## Step 9: In short

- Delta changes with price (gamma), volatility (vanna) and time (charm).
- Falling volatility and rising price go together on the same day.
- In our count neither the next day nor the next five followed from it.

## Check yourself

**1. The price stands still for a day. Why might a hedging firm still buy coins?**

- A. It expects a rise
- B. The delta of its options shrank because time passed
- C. The exchange asks it to

> [!success]- Answer
> **B. The delta of its options shrank because time passed** That is charm: fewer coins are needed to hedge the same options.

**2. Vanna is −5 million $ per point, and volatility rises by 3 points. What do firms do?**

- A. Sell for about 15 million dollars
- B. Buy for about 15 million dollars
- C. Nothing

> [!success]- Answer
> **A. Sell for about 15 million dollars** (−5) × (+3) = −15, and minus means selling.

**3. When is charm strongest?**

- A. A year before the end
- B. On weekends only
- C. In the last days, near the strikes of the next expiry

> [!success]- Answer
> **C. In the last days, near the strikes of the next expiry** Close to the end, delta must decide between 0 and 1 quickly.

**4. Which of these does the what-if map take into account?**

- A. New option trades of the next days
- B. The options that are open now, at other prices and later moments
- C. A jump in volatility during a crash

> [!success]- Answer
> **B. The options that are open now, at other prices and later moments** It holds everything else still. That is its use and its limit.

**5. After a feared event, volatility falls and the price rises. What do we know?**

- A. Vanna caused the rise
- B. The rise fits the sign of vanna, but relief alone would also explain it
- C. Options had nothing to do with it

> [!success]- Answer
> **B. The rise fits the sign of vanna, but relief alone would also explain it** One story that fits is not proof. You would need many events, counted beforehand.

---

Up: [[Academy Index]] · Previous: [[AC E2.3 The gamma field, and the replay of a day|The gamma field, and the replay of a day]] · Next: [[AC E2.5 Who pays for what - option trades as they happen|Who pays for what: option trades as they happen]]
