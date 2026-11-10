---
tags: [plain-english]
---

# Crypto versus futures

Up: [[Plain English Index]] · Previous: [[PE-14 Order flow and footprints]] · Next: [[PE-16 Risk management]]

## Why crypto is in the project

Footprints need **every individual trade**, including which side was aggressive. For CME futures like ES, that data is sold by data companies. For Bitcoin and Ethereum, the exchange Binance publishes it **free**. So crypto is where you can learn order flow without paying.

The project uses Binance's **perpetual futures** (BTCUSDT, ETHUSDT). They behave like futures but never expire.

## What carries over to ES

The **methods** carry over:

- reading footprints, delta and point of control
- backtesting without peeking at the future
- realistic costs
- testing on unseen data to avoid fooling yourself

## What doesn't

The **markets** are different:

| | ES (CME) | Bitcoin (Binance) |
|---|---|---|
| Trading hours | Sunday evening to Friday, daily break | Every minute of every day |
| Contract switches | Every 3 months | Never (perpetual) |
| Fees | Fixed dollars per contract | Percentage of the trade's value (about 0.05%) |
| Typical size unit | Whole contracts | Fractions of a coin (0.001 BTC) |
| Who trades | Institutions, funds, hedgers | Much more retail, global, 24/7 |

So a pattern found on Bitcoin is a hypothesis for ES, not a fact. It needs testing on ES data before you trust it there.

## Things the program does differently for crypto

- The market never "closes", so the freshness badge can say STALE on a Saturday for crypto, while ES is legitimately shut.
- A "day" is midnight to midnight UTC (Binance's convention).
- The Sharpe ratio uses 365 days a year instead of 252.
- Fees are charged as a percentage. The 0.05% default is a placeholder until you know your account's fee tier.
