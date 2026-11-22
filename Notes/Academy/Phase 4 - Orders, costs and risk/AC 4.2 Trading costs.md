---
tags: [academy, lesson]
lesson: costs
path: required
minutes: 6
source: frontend/src/academy/lessons/p4-2-costs.lesson
---

# 4.2 Trading costs

> **In plain words:** Commissions and slippage are paid on every trade. They decide whether a small edge survives, especially on short timeframes.

Up: [[Academy Index]] · Previous: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]] · Next: [[AC 4.3 Stops, targets and R|Stops, targets and R]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.2 · about the Backtest and Research tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. What a trade costs
2. Costs in points and ticks
3. Why costs kill most short-term ideas
4. Check yourself (3 questions)

## Step 1: What a trade costs

Every round trip (in and out) pays twice:

- **Commission** to the broker and exchange, on the way in and on the way out.
- **Slippage**: filling worse than the price you saw, on the way in and on the way out.

The app's standard figures are deliberately on the high side, so backtests err towards too expensive rather than too cheap:

| Market | Commission | Slippage |
|---|---|---|
| ES, NQ, YM, RTY | $3.50 per contract per side | 1 tick per fill |
| BTC, ETH | 0.05% of the trade's value per side | 1 tick per fill |

![[fig-costs.svg]]
*Figure: One ES round trip: $7 of commission plus $25 of slippage, $32 in all.*

## Step 2: Costs in points and ticks

It helps to translate costs into the price move needed to break even:

- **ES**: $32 per round trip ÷ $50 per point = **0.64 points**, about 2.6 ticks.
- **NQ**: $7 commission + 2 × $5 slippage = $17 ÷ $20 per point = **0.85 points**.
- **BTC at $100,000**: 2 × 0.05% × $100,000 = $100 per coin in commission, plus 2 × $0.10 slippage: about **$100 per coin**, a 0.1% move.

> [!example] On the chart: The cost of one round trip
> **In the app:** this step's *Show on the chart* button opens **ES** on **5-minute candles** and marks lines as far from the latest close as one round trip of costs (commission both ways plus one tick of slippage each way), compared with a typical bar's range. A card beside the chart reads out the actual numbers.
>
> The dashed lines show how far the price must move from the latest close just to pay for one round trip, compared with the size of a typical bar on this timeframe.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 5m.

## Step 3: Why costs kill most short-term ideas

Costs are fixed per trade, but the average move per trade shrinks with the timeframe. On 1-minute ES bars, a typical bar might span a point or two, so the 0.64-point cost eats a large share of every expected move. On daily bars the same cost is a tiny fraction.

Two consequences:

1. **A strategy that trades often needs a bigger edge per trade.** Ten trades a day at 0.64 points each costs 6.4 points a day.
2. **Small "edges" found in research are often smaller than costs.** The signal lab (lesson [[AC E3.1 Does this signal predict anything|Does this signal predict anything?]]) compares every signal's spread with one round trip of costs and says so when a signal is real but too small to trade.

> [!warning] Careful
> Your real costs depend on your broker and account. Enter them in the Fees and slippage step of the Backtest tab. The robustness lab also re-runs every test with double and triple costs, because cost estimates are uncertain.

> [!info] Hidden costs a backtest does not see
> - **Spread in thin hours**: overnight, the spread can widen beyond one tick, so slippage is larger.
> - **Market impact**: large orders move the price against themselves. For one or a few ES contracts this is negligible; for big size it is not.
> - **Funding** on crypto perpetuals: holding a position across a funding time pays or receives the funding rate (lesson [[AC E4.1 Funding, open interest, long-short ratios and DVOL|Funding, open interest, long/short ratios and DVOL]]). Short-term backtests here do not charge it.
> - **Data and platform fees**, taxes and the cost of your own time.
>
> None of these make a strategy better. If a result only works with zero costs, it does not work.

## Check yourself

**1. How much does one ES round trip cost with the app's standard figures?**

- A. $7
- B. $32
- C. $12.50

> [!success]- Answer
> **B. $32** Commission $3.50 × 2 = $7, plus slippage of one $12.50 tick on entry and on exit = $25; $32 in total.

**2. A strategy makes 0.5 points per trade on ES before costs. What happens after costs?**

- A. It loses about 0.14 points per trade, because one round trip costs about 0.64 points
- B. It still makes 0.5 points
- C. It makes 1.14 points

> [!success]- Answer
> **A. It loses about 0.14 points per trade, because one round trip costs about 0.64 points** The edge before costs is smaller than the cost of trading it, so the net result per trade is negative.

**3. Why does the robustness lab re-run tests with double and triple costs?**

- A. To make results look worse on purpose
- B. Cost estimates are uncertain, and a real edge should survive somewhat higher costs
- C. Because brokers double their fees at night

> [!success]- Answer
> **B. Cost estimates are uncertain, and a real edge should survive somewhat higher costs** If profit disappears with slightly higher costs, the edge is thinner than the uncertainty about costs.

---

Up: [[Academy Index]] · Previous: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]] · Next: [[AC 4.3 Stops, targets and R|Stops, targets and R]]
