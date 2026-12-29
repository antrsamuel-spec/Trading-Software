---
id: D-190
date: 2026-12-29
status: active
tags: [decision, workspace, orderflow]
---

# D-190: cumulative volume delta has a window of its own

Index: [[DECISIONS]]

> **In plain words:** a separate window shows whether buyers or sellers have been pushing, beside whatever charts you have open.

## Decided
- `CVD` opens it, from **+ Open** too. Perpetual and spot, live, per day (midnight UTC) or over up to 1,000 candles.
- The numbers come from the exchange's own candles, the same ones the spot and perpetual delta strip in a chart uses.
- A market without a spot listing says so; contracts such as 1000PEPE are converted to the same units.

## Why
The owner's description of the desktop names a cumulative delta panel beside the charts. The strip inside a chart stays: it lines delta up with the candles above it.
