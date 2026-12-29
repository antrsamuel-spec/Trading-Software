---
tags: [academy, lesson]
lesson: setup-reversal
path: required
minutes: 10
source: frontend/src/academy/lessons/p5-13-setup-reversal.lesson
---

# 5.13 Setup 3: the failed break

> **In plain words:** The full form for trading back into a range when a breakout fails, and why it is harder than it looks.

Up: [[Academy Index]] · Previous: [[AC 5.12 Setup 2 - the breakout|Setup 2: the breakout]] · Next: [[AC 6.1 Where an edge can come from|Where an edge can come from]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.13 · about the Builder window tab |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.12 Setup 2 - the breakout|Setup 2: the breakout]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Bid**: A waiting order to buy.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Open interest**: How many contracts are open right now.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **VWAP**: Today's average price, counting big trades more.

## What you will learn

1. The reason
2. The form
3. A worked trade
4. The second failure
5. What order flow adds
6. Common mistakes
7. Build and test it
8. Check yourself (4 questions)

## Step 1: The reason

The price drops below an obvious low. Stops are hit and breakout sellers jump in. If somebody large buys all of it, the price returns above the low. Now the sellers are **trapped** and must buy back.

**Who loses?** The breakout sellers.

**The danger:** you trade against a move that has just shown strength. If you are wrong, it can be fast.

## Step 2: The form

| Part | Rule (15-minute candles, long side) |
|---|---|
| Context | `Choppiness index` 14 on this chart above 50 (no strong trend) |
| Trigger | Low below `Previous day low`, and close above `Previous day low` |
| Filter | Lower wick at least half of the bar range |
| Entry | Next open |
| Invalidation | Below the candle's low. In the Builder: 1.5 × ATR |
| Target | 2 R, or VWAP if watched by hand |
| Time limit | 16 candles (4 hours) |
| Limit | One entry per day |

A rule for the wick: `Lower wick` **is above** `Bar range (high - low)` × 0.5. Use the × box.

> [!example] On the chart: Prior-day levels
> **In the app:** this step's *Show on the chart* button opens **BTC** on **15-minute candles** and marks the previous trading day's high, low and close as lines, and today's open. A card beside the chart reads out the actual numbers.
>
> Look at yesterday's low. Did today's price go below it and come back? How many candles did it take?
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 15m.

## Step 3: A worked trade

Invented numbers. Yesterday's low is $57,000. A candle falls to $56,850 and closes at $57,080. Today's VWAP is $57,700.

- Entry: $57,090
- Stop: $56,800, just under the low
- Target: VWAP, $57,700
- Cost: about $57

| | Per coin |
|---|---|
| Loss | 290 + 57 = **$347** |
| Win | 610 − 57 = **$553** |
| Break-even win rate | 347 ÷ 900 = **39 %** |

Now compare with waiting for one more candle and entering at $57,250, same stop and target:

Loss 450 + 57 = $507, win 450 − 57 = $393, break-even **56 %**. "Waiting for confirmation" has a price. It must raise the win rate by a lot to be worth it.

## Step 4: The second failure

Sometimes the return fails too. Price goes back below the low. Then your reason is gone: **out**, without discussion. The second break is often the real one, because the buyers who defended it are now trapped.

Never add to this trade while it loses. That turns a small planned loss into a large one.

## Step 5: What order flow adds

| Place | What supports the idea |
|---|---|
| Footprint at the low | Heavy selling, no progress, close away from it |
| Delta | Very negative on the poke, positive on the return |
| Heatmap | The bids at the low stayed and traded |
| Open interest | Fell on the poke: stops and forced sellers |

The example in [[AC 3.17 Putting it together - one move, read from start to finish|Putting it together: one move, read from start to finish]] is this setup, seen through every tool.

## Step 6: Common mistakes

- **Buying the fall.** The setup needs the close back **above**. Before that there is no setup.
- **Every low is a level.** Use levels defined in advance: yesterday's low, or the low of the week.
- **In a strong trend.** Lows break one after another. The context rule exists for that.
- **Five tries a day.** After one failure the market told you something. Listen.

## Step 7: Build and test it

> [!example] In the app: Builder window tab
> The *Show me* button opens the Builder window tab and outlines the part described here.
>
> Stage 7: close after 16 bars, at most 1 entry per day.

15-minute tests reach back 59 days, with at most one trade per side and day. That means **few trades**. Use several coins for more of them, but remember that coins move together, so ten coins are not ten times the evidence.

> [!info] Measuring "trapped" without seeing anyone
> You never see who is trapped. But you can measure the result: after a failed break, is the return over the next hour larger than after **other** candles of the same size and colour? That comparison group matters. Prices often bounce a little after any sharp fall. Only the extra part belongs to the setup.

## Check yourself

**1. What must happen before this setup exists?**

- A. The price falls below the low
- B. A candle closes back above the low
- C. RSI falls below 30

> [!success]- Answer
> **B. A candle closes back above the low** Below the low, it may be a real break.

**2. Confirmation moves your entry from $57,090 to $57,250 with the same stop and target. What changes?**

- A. Nothing important
- B. Loss grows, win shrinks, and the needed win rate rises
- C. The costs fall

> [!success]- Answer
> **B. Loss grows, win shrinks, and the needed win rate rises** You pay for certainty with price.

**3. The price falls below the low again. What do you do?**

- A. Buy more at the better price
- B. Widen the stop
- C. Leave, because the reason is gone

> [!success]- Answer
> **C. Leave, because the reason is gone** The plan said where it is wrong.

**4. You test on ten coins and get ten times more trades. Is that ten times the evidence?**

- A. No, because coins often move together
- B. Yes
- C. Only with stops

> [!success]- Answer
> **A. No, because coins often move together** One crash creates ten similar trades.

---

Up: [[Academy Index]] · Previous: [[AC 5.12 Setup 2 - the breakout|Setup 2: the breakout]] · Next: [[AC 6.1 Where an edge can come from|Where an edge can come from]]
