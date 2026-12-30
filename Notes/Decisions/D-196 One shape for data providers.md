---
id: D-196
date: 2026-12-30
status: active
tags: [decision, data]
---

# D-196: screens ask a provider, not Binance

Index: [[DECISIONS]]

> **In plain words:** the app now has one plug shape for data sources. Binance is the only plug so far. Contracts with an end date can be looked at too.

## Decided
- `frontend/src/providers/`: one interface (`types.ts`), Binance as the first adapter. Feeds and screens use only the interface.
- Dated crypto futures (current and next quarter) are markets of their own, named like `BTC_261225`. No funding, no positioning data, no spot comparison: the app has none for them that it has checked.

## Why
The owner's instruction of 30 December 2026 (stage 2 of D-195): users connect their own provider, and futures should be possible.

## Not settled
Whether the interface fits a futures provider such as Rithmic is unknown until its developer kit has been read (stage 3).
