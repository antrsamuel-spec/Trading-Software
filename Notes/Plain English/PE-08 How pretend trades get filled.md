---
tags: [plain-english]
---

# How pretend trades get filled

Up: [[Plain English Index]] · Previous: [[PE-07 No peeking into the future]] · Next: [[PE-09 Reading the results]] · Technical version: [[Fill Rules]]

In real trading you rarely get exactly the price you see. The backtester copies that, always leaning towards the **worse** outcome so results aren't flattering.

## Kinds of order

- **Market order:** "trade now at whatever the price is". Filled at the next bar's opening price.
- **Limit order:** "only buy at this price or cheaper" (or sell at this price or higher).
- **Stop order:** "once the price reaches this level, trade". Often used as a safety exit to cap a loss.

## The cautious rules

- **Slippage:** market and stop orders get filled one tick ($12.50 on ES) worse than the price seen.
- **Limit orders must be beaten, not just touched.** If you bid 99 and the lowest price was exactly 99, you're assumed **not** filled; there might have been a queue of buyers ahead of you. The price must go below 99.
- **When a bar could have hit both your safety exit and your profit target,** you can't tell from a 5-minute bar which came first, so the loss is assumed.
- **Real prices only.** ES trades in quarter-point steps. A safety exit worked out as 7779.2857 is rounded to a real price, 7779.25 or 7779.00, whichever is worse for you.

## Costs

Every contract pays a **commission** each time it's bought or sold: $2.50 by default. That's a guess until you give your broker's real figure.

## At the end of the data

Any open pretend position is closed at the last price, so every trade appears in the list.
