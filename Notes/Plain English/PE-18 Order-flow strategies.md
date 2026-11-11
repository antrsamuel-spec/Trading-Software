---
tags: [plain-english]
---

# Order-flow strategies

Up: [[Plain English Index]] · Previous: [[PE-17 Gamma levels]] · Next: [[PE-19 Robustness]]

## What's new

Until now, strategies only saw **prices**. Now they can also see **who was pushing**: in every bar, how much was bought by impatient buyers and sold by impatient sellers (see [[PE-14 Order flow and footprints]]).

## The three examples

- **Stacked imbalance:** several prices in a row where buyers overwhelmed sellers (3 to 1 or more) means strong buying; follow it. Same for selling.
- **Delta divergence:** price makes a new high, but sellers were the aggressive side. The rise may be weak, so bet against it. Mirror image at a new low.
- **Delta momentum:** over the last few bars, if clearly more volume was aggressive buying than selling, go long; the opposite, go short.

Each one holds a trade for a set number of bars. You can add stops and targets from the risk section.

These are **examples to learn from**. Nothing here says they make money; most simple ideas don't after fees.

## Why only whole past days

The test uses Binance's **complete daily files** of every trade, which are exact. Today's file is published tomorrow, so today is never included. The first time a day is used it downloads (about a minute), then it's saved.

## Why gamma isn't in the tests

Old options data isn't free. Without knowing what the gamma levels *were* in the past, testing them would mean cheating with today's numbers.

Technical: [[D-056 Strategies can read order-flow columns|D-056]], [[D-057 Order-flow backtests use whole past days, at most 14|D-057]], [[D-058 Stacked imbalance definition|D-058]], [[D-059 Three example order-flow strategies|D-059]], [[D-060 Gamma levels are not backtested|D-060]]
