---
tags: [academy, lesson]
lesson: costs
path: required
minutes: 6
source: frontend/src/academy/lessons/p4-02-costs.lesson
---

# 4.2 Trading costs

> **In plain words:** Commissions and slippage are paid on every trade. They decide whether a small edge survives, especially on short timeframes.

Up: [[Academy Index]] · Previous: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]] · Next: [[AC 4.3 Stops, targets and R|Stops, targets and R]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.2 · about the Backtest window and Research window tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]

> [!abstract]- Words used here
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. What a trade costs
2. Costs as a price move
3. Why costs kill most short-term ideas
4. Check yourself (3 questions)

## Step 1: What a trade costs

Every round trip (in and out) pays twice:

- **Commission** (the exchange fee), on the way in and on the way out.
- **Slippage**: filling worse than the price you saw, on the way in and on the way out.

The app's standard figures, used unless you change them in the Backtest window:

| Cost | Standard value |
|---|---|
| Commission | 0.05% of the trade's value per side (Binance's standard taker fee) |
| Slippage | 1 tick per fill |

![[fig-costs.svg]]
*Figure: One round trip: commission in, slippage in, slippage out, commission out.*

## Step 2: Costs as a price move

It helps to translate costs into the move needed just to break even:

- **Bitcoin at $60,000**: 2 × 0.05% × $60,000 = $60 per coin of commission, plus 2 × $0.10 of slippage: about **$60.20 per coin**, a 0.1% move.
- **A coin at $1**: the same 0.1% in commission, but one tick can be a much larger share of the price, so slippage weighs more.

On thin, cheap coins real slippage is often several ticks, so the standard one tick is optimistic there. Raise it in the Fees and slippage step for small coins.

> [!example] On the chart: The cost of one round trip
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks lines as far from the latest close as one round trip of costs (commission both ways plus one tick of slippage each way), compared with a typical bar's range. A card beside the chart reads out the actual numbers.
>
> The dashed lines show how far the price must move from the latest close just to pay for one round trip, compared with the size of a typical bar on this timeframe.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

> [!question] Practice: What does a round trip cost?
> In the app this gives a new task with new numbers each time.

## Step 3: Why costs kill most short-term ideas

Costs are fixed per trade, but the average move per trade shrinks with the timeframe. On 1-minute bars, a typical bar might span 0.05% to 0.1%, so a 0.1% round trip eats a whole bar's move. On daily bars the same cost is a small fraction.

Two consequences:

1. **A strategy that trades often needs a bigger edge per trade.** Ten round trips a day at 0.1% each cost 1% a day.
2. **Small "edges" found in research are often smaller than costs.** The signal lab (lesson [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]) compares every signal's spread with one round trip of costs and says so when a signal is real but too small to trade.

> [!warning] Careful
> Your real fee depends on your account tier and on whether your orders are filled as maker or taker. Enter your own figures in the Fees and slippage step. The robustness lab also re-runs every test with double and triple costs, because cost estimates are uncertain.

> [!info] Costs a backtest does not see
> - **Funding** on perpetuals: positions held across funding times pay or receive the funding rate (lesson [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]]). Every backtest charges and credits it, together with the dividends of shares, and shows the sum in the line **Funding**.
> - **Wider spreads** in quiet hours and on small coins, so real slippage is larger.
> - **Market impact**: large orders move the price against themselves, especially on thin coins.
> - **Platform and withdrawal fees**, taxes, and the cost of your own time.
>
> None of these make a strategy better. If a result only works with zero costs, it does not work. (On CME futures, costs are fixed dollars per contract instead, for example about $3.50 commission per side plus a $12.50 tick of slippage on ES.)

## Check yourself

**1. A round trip on Bitcoin at $60,000 with standard costs costs about how much per coin?**

- A. $6
- B. About $60
- C. About $600

> [!success]- Answer
> **B. About $60** Commission 0.05% each way is $30 + $30, plus two ticks of slippage ($0.20): about $60.20, a 0.1% move.

**2. A strategy makes 0.06% per trade on average before costs. What happens after standard costs?**

- A. It loses about 0.04% per trade, because one round trip costs about 0.1%
- B. It still makes 0.06%
- C. It makes 0.16%

> [!success]- Answer
> **A. It loses about 0.04% per trade, because one round trip costs about 0.1%** The edge before costs is smaller than the cost of trading it, so the net result per trade is negative.

**3. Why should you raise slippage for small, cheap coins?**

- A. Binance charges them more commission
- B. Their spreads are wider and the order book thinner, so real fills are often several ticks worse
- C. Because their prices are rounded

> [!success]- Answer
> **B. Their spreads are wider and the order book thinner, so real fills are often several ticks worse** The standard one tick of slippage fits liquid markets. Thin coins usually fill worse, and the backtest should reflect that.

---

Up: [[Academy Index]] · Previous: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]] · Next: [[AC 4.3 Stops, targets and R|Stops, targets and R]]
