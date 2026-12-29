---
tags: [academy, lesson]
lesson: setup-breakout
path: required
minutes: 10
source: frontend/src/academy/lessons/p5-12-setup-breakout.lesson
---

# 5.12 Setup 2: the breakout

> **In plain words:** The full form for trading out of a range, the numbers, why most breakouts fail, and how to test it.

Up: [[Academy Index]] · Previous: [[AC 5.11 Setup 1 - the pullback in a trend|Setup 1: the pullback in a trend]] · Next: [[AC 5.13 Setup 3 - the failed break|Setup 3: the failed break]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.12 · about the Builder window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.11 Setup 1 - the pullback in a trend|Setup 1: the pullback in a trend]] and [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Bid**: A waiting order to buy.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Open interest**: How many contracts are open right now.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The reason
2. Three parts of a range worth trading
3. The form
4. A worked trade
5. Real or false? Clues during the move
6. Order choices
7. Build and test it
8. Check yourself (4 questions)

## Step 1: The reason

A range is a truce. Above it, short sellers have their stops. When the price gets there, the stops become buy orders. New buyers join. That can start a move.

**Who loses?** Shorts who are forced to buy at a worse price.

**Why does it often fail?** Everyone can see the level. Large sellers may use all that buying to sell. Then the price falls back, and the late buyers are the ones who lose.

## Step 2: Three parts of a range worth trading

- **Time**: it lasted long enough for traders to notice it, for example 40 candles.
- **Edges**: touched at least twice each.
- **Quiet**: the candles got smaller. `Squeeze` gives 1 when Bollinger Bands sit inside Keltner Channels ([[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]).

## Step 3: The form

| Part | Breakout rule (1-hour candles, long side) |
|---|---|
| Context | `Squeeze` was 1 within the last bars (use 1 bar ago) |
| Trigger | Close crosses above `Donchian Channels` upper, 1 bar ago, 40 bars |
| Filter | `Relative volume (volume / its average)` 20 above 1.5 |
| Entry | Next open |
| Invalidation | 1.5 × ATR below the entry |
| Target | None. Trailing stop of 2.5 ATR |
| Time limit | 48 candles |
| Size | 0.5 % at risk |

Why "1 bar ago"? The channel of the **current** bar includes the current high. Nothing can close above its own high.

## Step 4: A worked trade

Invented numbers. Range $58,000 to $59,000. A 1-hour candle closes at $59,050 on twice the normal volume. ATR $240.

- Entry: $59,060
- Stop: 59,060 − 360 = **$58,700**. That is back inside the range, where the reason is gone.
- Cost: about $59

| Case | Exit | Result per coin |
|---|---|---|
| Fails at once | $58,700 | −360 − 59 = −$419 |
| Drifts, time limit | $59,200 | 140 − 59 = $81 |
| Trend, trailed out | $60,400 | 1,340 − 59 = $1,281 |

Say 65 % fail, 20 % drift and 15 % trend:

0.65 × (−419) + 0.20 × 81 + 0.15 × 1,281 = −272 + 16 + 192 = **−$64**

With 25 % trends and 55 % failures: −230 + 16 + 320 = **+$106**.

Breakout trading lives from a few large wins. Miss two of them and the year is different.

## Step 5: Real or false? Clues during the move

| Clue | Points to a real one | Points to a false one |
|---|---|---|
| Volume | Higher than usual | Normal or low |
| After the break | Stays outside | Back inside within a few candles |
| Footprint | Buying moves the price | Buying, no progress |
| Orderbook | New bids appear behind | The old side refills |
| Open interest | Rises: new positions | Falls: only stops |

All five are clues and no proof. Some can be tested here (volume, delta, open interest). The orderbook cannot.

## Step 6: Order choices

- **Stop order above the range**: gets in at once, also on every false poke.
- **Close above**: later, fewer false starts, worse price.
- **Retest**: wait for a return to the edge. Best price, but the strongest moves never come back. You then trade only the weak ones.

The last point is the same trap as with easily filled limit orders ([[AC 3.2 What happens inside the order book|What happens inside the order book]]).

## Step 7: Build and test it

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Stage 5: set the stop to 1.5 ATR, no target, and the trailing stop to 2.5 ATR.

Compare three versions and count all three: with the squeeze rule, without it, and without the volume rule. If the plain breakout does as well, drop the extra rules.

> [!info] Why breakouts are hard to test well
> Profit comes from a few trades. Take the best three out of a test of 80 trades and look again. If the rest loses, you have three data points, not 80. The bootstrap in Robustness shows this: many re-drawn versions miss the big winners and lose.

## Check yourself

**1. Why use the channel from one bar ago?**

- A. To trade earlier
- B. The current channel already contains the current high
- C. It is smoother

> [!success]- Answer
> **B. The current channel already contains the current high** A close cannot be above a channel that includes its own high.

**2. A breakout method wins 30 % of its trades. Is that a problem?**

- A. Yes, always
- B. Not if the wins are large enough after costs
- C. Yes, because it is below half

> [!success]- Answer
> **B. Not if the wins are large enough after costs** Expectancy decides, not the win rate.

**3. What is the hidden price of waiting for a retest?**

- A. You miss the strongest moves, which never return
- B. Higher fees
- C. A wider stop

> [!success]- Answer
> **A. You miss the strongest moves, which never return** You collect mainly the weaker ones.

**4. Price breaks out and open interest falls. Which reading fits?**

- A. New buyers open positions
- B. Old short positions are being closed
- C. The data is broken

> [!success]- Answer
> **B. Old short positions are being closed** Falling open interest means positions are closed, so few new ones support the move.

---

Up: [[Academy Index]] · Previous: [[AC 5.11 Setup 1 - the pullback in a trend|Setup 1: the pullback in a trend]] · Next: [[AC 5.13 Setup 3 - the failed break|Setup 3: the failed break]]
