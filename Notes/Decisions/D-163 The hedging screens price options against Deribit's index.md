---
id: D-163
date: 2026-12-28
status: active
tags: [decision, options]
---

# D-163: The hedging screens price options against Deribit's index

Index: [[DECISIONS]] · OBRIUM item 1 · Changes: the one price for every expiry from D-144

> **In plain words:** the screens showed a price that was not Bitcoin's price. It was a middle value of futures that end months from now. Now they show the exchange's index price, say so, and say how old it is.

## What was wrong
`priceOf()` took the middle of all expiries' futures, weighted by their number of options. Far expiries trade above the index, so the "price" on GEX was 48,779 while the index was about 48,530.

## Now
- Reference price: **Deribit's index**, on GEX with its age.
- Each option's figures use **its own expiry's future** (index × basis, basis = that future ÷ index).
- Zero gamma is an **index** price: index and all futures move together.
- The Python engine does the same; the golden file both are tested against has a basis per expiry.

## Effects
- Levels, sizes and walls on GEX, GXM, GXF, GRK, RGM and the chart's gamma panel differ somewhat from before.
- **The option record gets one new optional field** (`basis`) in the browser's books, and a sixth figure in the server's hourly feed. Older records load as before, with basis 1. Their price is the old middle price, so a comparison across the change is off by that difference.
- Server recordings store `spot`; from now it is the index.
