---
id: D-175
date: 2026-12-28
status: active
tags: [decision, alerts]
---

# D-175: Condition alerts in the bell's panel

Index: [[DECISIONS]] · OBRIUM item 7 · Rules: [[D-174 How condition alerts decide]]

> **In plain words:** the bell at the top can now warn you about more than a price: an indicator, a sudden move, a big trade, a headline and more.

## Decided
- Set them in the bell's panel, under the price alarms: up to three conditions, all or any, how often, quiet time, an end, on candle close.
- Watchable now: price, percent move, indicator value, volume spike, large trade, order book imbalance (within 1 % of the middle), headline word, calendar countdown.
- Not yet: funding, open interest, cumulative delta, liquidations, strategy signals (no live data wired).
- Only the data the saved rules need is opened. A feed that is not current counts as no data.
- After a reload a rule first looks without firing; "once" and the quiet time are remembered.
- Stored in a new key `alerts.v1`, with the last 50 firings; listed on the storage page.
- Checked only while the page is open. Alerts with the page closed are item 5.
