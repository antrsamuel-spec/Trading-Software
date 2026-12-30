---
tags: [academy, lesson]
lesson: gamma
path: required
minutes: 12
source: frontend/src/academy/lessons/p5-09-gamma.lesson
---

# 5.9 Options gamma levels (estimates)

> **In plain words:** What options gamma is, why dealer hedging might pin or push prices, how the app estimates the levels from Deribit, and what it has to assume.

Up: [[Academy Index]] · Previous: [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]] · Next: [[AC 5.10 The anatomy of a trade setup|The anatomy of a trade setup]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | A tool of this app |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.9 · about the Chart window tab |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]

> [!abstract]- Words used here
> - **Market maker**: A trader who keeps both buy and sell orders waiting and earns the gap between them.
> - **Open interest**: How many contracts are open right now.
> - **Tick**: The smallest step a price can move.
> - **Volatility**: How much the price moves, in either direction.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.

## What you will learn

1. Options in one paragraph
2. Why dealers' hedging matters
3. The levels the app shows
4. Every control of the gamma panel
5. More than three lines
6. Why everything says ESTIMATE
7. Recording history
8. Check yourself (3 questions)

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

In a chart window, open **Settings**, the gear at its bottom left, and tick **Gamma levels (estimate)** (BTC and ETH only). Dashed lines appear on the chart, and a panel below shows the gamma per strike.

> [!example] On the chart: Gamma levels
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** (gamma levels switched on) and marks the estimated call wall, put wall and zero-gamma lines from Deribit's options, dashed, with the per-strike panel below the chart. A card beside the chart reads out the actual numbers.
>
> The estimated levels from Deribit's options, as dashed lines. The panel under the chart shows put gamma (red) and call gamma (green) per strike.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h → tick Gamma levels (estimate).

## Step 4: Every control of the gamma panel

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Candles) and outlines the part described here.
>
> Gamma levels exist for BTC and ETH only. Tick this, and lines appear on the chart with a panel below.

- **Expiries within** (7 to 365 days): which options count. 7 days shows the nearest pressure. 365 days adds slow, distant options.
- **Price used**: the coin's price in the calculation.
- **Total GEX**: dollars that hedgers would have to trade per 1 % move, if the assumption holds.
- **Bars**: red to the left for puts, green to the right for calls, one row per strike.
- **Recording**: saved hourly snapshots, for tests later.

> [!info] How to find out whether gamma levels matter
> Write down the call wall and put wall once a day at the same time. A week later, check how often the price turned within 0.3 % of a wall. Do the same for prices the same distance away where there is no wall. Compare.
>
> If both behave alike, the walls are decoration. Round numbers are a special trap: strikes **are** round numbers, so compare with other round numbers.

## Step 5: More than three lines

The levels on the chart are the short version. The terminal has six pages for the long one: every strike (`GEX`), every expiry (`GXM`), the field behind the price with a replay (`GXF`), what time and volatility do (`GRK`), who pays for which options (`FLOW`), and the state of the market (`RGM`). The elective track *Reading the options market* goes through them one by one. It begins with [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]].

## Step 6: Why everything says ESTIMATE

Nobody publishes who actually holds the options. The calculation **assumes** dealers are long calls and short puts, the common public convention. If that is wrong, the signs flip and the levels mean something else. Treat them as a rough map of where open interest is concentrated, never as a signal.

> [!info] How the numbers are calculated
> - **Data**: Deribit's full public options list for BTC and ETH: every strike and expiry, with open interest and Deribit's mark implied volatility. The levels on the chart exist for Bitcoin and Ether only; the pages of the terminal also cover five smaller coins, which have few options. Options on other exchanges and on funds are not counted. In 2025 and 2026, those on the largest US Bitcoin fund were about as large as Deribit's.
> - **Gamma**: the Black-Scholes formula with Deribit's mark implied volatility, a zero interest rate and a 365-day year.
> - **Gamma exposure (GEX)** per option = gamma × open interest × contract size × price² × 1%: the dollar amount of hedging needed for a 1% move. Calls count positive, puts negative (the dealer assumption).
> - **Zero gamma**: the price where total GEX changes sign, searched within ±20% of the current price with implied volatilities held fixed. If there are several, the nearest counts.
> - **Expiries**: those within 90 days by default.
>
> Deribit rounds the gamma it publishes, so the app's own figures differ slightly from Deribit's display; the project's verification allows for that rounding (finding F-029).

## Step 7: Recording history

Deribit's free data has no history of open interest, so the levels cannot be backtested honestly yet (lesson [[AC 6.12 Order-flow strategies and their limits|Order-flow strategies and their limits]]). While the app runs, it saves an options snapshot once an hour (about 44 KB each). The gamma panel shows how many hours have been recorded. After a few months, those snapshots will make it possible to test whether the levels ever mattered.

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

Up: [[Academy Index]] · Previous: [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]] · Next: [[AC 5.10 The anatomy of a trade setup|The anatomy of a trade setup]]
