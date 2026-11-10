---
id: D-037
date: 2026-11-10
status: active
tags: [decision]
---

# D-037: Open positions closed at the end of the data

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** When the data runs out, any open pretend trade is closed so the totals add up.

**Decision:** A position still open on the last bar is closed at that bar's close, with slippage and commission, and labelled 'end of data'.

**Why:** Every trade then appears in the trade list, and the sum of trade P&L equals the change in equity (tested).

**Notes:** That final exit is artificial; the trade list shows it with its own reason.
