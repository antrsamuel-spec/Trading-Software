---
tags: [academy, lesson]
lesson: gamma
path: optional
minutes: 8
source: frontend/src/academy/lessons/e7-1-gamma.lesson
---

# E8.1 Options gamma levels (estimates)

> **In plain words:** What options gamma is, why dealer hedging might pin or push prices, how the app estimates the levels from Deribit, and what it has to assume.

Up: [[Academy Index]] · Previous: [[AC E7.1 Combining strategies|Combining strategies]] · Next: [[AC E9.1 From idea to evidence - a research routine|From idea to evidence: a research routine]]

| | |
|---|---|
| Path | Options gamma levels · optional · relevant |
| Kind | A tool of this app |
| Time | about 8 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E8.1 · about the Chart tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Market maker**: A trader who keeps both buy and sell orders waiting and earns the gap between them.
> - **Open interest**: How many contracts are open right now.
> - **Tick**: The smallest step a price can move.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Options in one paragraph
2. Why dealers' hedging matters
3. The levels the app shows
4. Why everything says ESTIMATE
5. Recording history
6. Check yourself (3 questions)

## Step 1: Options in one paragraph

An **option** gives its buyer the right to buy (a **call**) or sell (a **put**) at a fixed price, the **strike**, before a date. Option prices change with the underlying price. **Delta** is how much an option's value changes per 1-point move in the underlying; **gamma** is how fast that delta itself changes.

## Step 2: Why dealers' hedging matters

The firms that sell options (dealers, market makers) usually do not want to bet on direction. They **hedge** by trading the underlying so their overall delta stays near zero. As the price moves, their delta changes by the gamma of the options they hold, so they must keep re-hedging:

- If dealers are **long gamma** (they own options), they sell into rises and buy into falls. Their hedging **dampens** moves; prices can look "pinned" near big strikes.
- If dealers are **short gamma** (they sold options), they must buy into rises and sell into falls. Their hedging **amplifies** moves.

So the strikes where a lot of gamma sits are watched as possible magnets or walls.

## Step 3: The levels the app shows

![[fig-gamma.svg]]
*Figure: Put gamma to the left, call gamma to the right, per strike. The largest bars are the walls.*

- **Call wall**: the strike with the largest call gamma, often treated as resistance.
- **Put wall**: the strike with the largest put gamma, often treated as support.
- **Zero gamma**: the price at which the estimated total dealer gamma changes sign; above it hedging is thought to calm the market, below it to amplify moves.

On the Chart tab, tick **Gamma levels (estimate)** (BTC and ETH only). Dashed lines appear on the chart, and a panel below shows the gamma per strike.

> [!example] On the chart: Gamma levels
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** (gamma levels switched on) and marks the estimated call wall, put wall and zero-gamma lines from Deribit's options, dashed, with the per-strike panel below the chart. A card beside the chart reads out the actual numbers.
>
> The estimated levels from Deribit's options, as dashed lines. The panel under the chart shows put gamma (red) and call gamma (green) per strike.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h → tick Gamma levels (estimate).

## Step 4: Why everything says ESTIMATE

Nobody publishes who actually holds the options. The calculation **assumes** dealers are long calls and short puts, the common public convention. If that is wrong, the signs flip and the levels mean something else. Treat them as a rough map of where open interest is concentrated, never as a signal.

> [!info] How the numbers are calculated
> - **Data**: Deribit's full public options list for BTC and ETH: every strike and expiry, with open interest and Deribit's mark implied volatility. Other coins have no comparable free options market, so gamma levels exist for Bitcoin and Ether only.
> - **Gamma**: the Black-Scholes formula with Deribit's mark implied volatility, a zero interest rate and a 365-day year.
> - **Gamma exposure (GEX)** per option = gamma × open interest × contract size × price² × 1%: the dollar amount of hedging needed for a 1% move. Calls count positive, puts negative (the dealer assumption).
> - **Zero gamma**: the price where total GEX changes sign, searched within ±20% of the current price with implied volatilities held fixed.
> - **Expiries**: those within 90 days by default.
>
> Deribit rounds the gamma it publishes, so the app's own figures differ slightly from Deribit's display; the project's verification allows for that rounding (finding F-029).

## Step 5: Recording history

Deribit's free data has no history of open interest, so the levels cannot be backtested honestly yet (lesson [[AC E2.3 Order-flow strategies and their limits|Order-flow strategies and their limits]]). While the app runs, it saves an options snapshot once an hour (about 44 KB each). The gamma panel shows how many hours have been recorded. After a few months, those snapshots will make it possible to test whether the levels ever mattered.

## Check yourself

**1. Dealers are long gamma. How does their hedging affect price moves?**

- A. It dampens them: they sell into rises and buy into falls
- B. It amplifies them
- C. It has no effect

> [!success]- Answer
> **A. It dampens them: they sell into rises and buy into falls** Long-gamma hedging trades against the move, which tends to calm the market.

**2. Why are the gamma levels labelled ESTIMATE?**

- A. Deribit's data is unreliable
- B. They depend on an assumption about who holds the options, which nobody can observe
- C. They are only updated once a week

> [!success]- Answer
> **B. They depend on an assumption about who holds the options, which nobody can observe** The dealer side (long calls, short puts) is assumed. If the real positioning differs, the levels mean something else.

**3. Why can't the levels be backtested yet?**

- A. They are too slow to compute
- B. There is no free history of options open interest; the app is recording its own hourly snapshots
- C. Backtests do not support crypto

> [!success]- Answer
> **B. There is no free history of options open interest; the app is recording its own hourly snapshots** Without past snapshots, a test would have to use today's options for the past: look-ahead.

---

Up: [[Academy Index]] · Previous: [[AC E7.1 Combining strategies|Combining strategies]] · Next: [[AC E9.1 From idea to evidence - a research routine|From idea to evidence: a research routine]]
