---
id: D-139
date: 2026-12-20
status: active
tags: [decision, footprint, chart]
---

# D-139: Footprint numbers from further out

Index: [[DECISIONS]] · Plain English: [[PE-70 Numbers from further out]] · Phase: [[Phase 53 - Footprint Numbers]] · Previous: [[D-138 Accounts and a start page|D-138]] · Builds on: [[D-131 One design, one chart|D-131]], [[D-058 Stacked imbalance definition|D-058]]

> **In plain words:** footprint numbers now show without zooming in so far, the way professional order-flow platforms show them.

**Reason:** owner request: numbers appeared only at about 74 pixels per candle, so only a few candles fitted on the screen.

| Choice | Why |
|---|---|
| Rows too thin for a number are combined on screen (1, 2, 5, 10 ... rows, at least 10 pixels tall) | Thin rows were the main reason numbers disappeared. Combined rows keep every trade; totals are exact |
| Point of control and imbalances are found among the rows as drawn; the readout says **Rows of** and gives the POC as drawn | What is outlined and what the readout says must agree |
| One number size for all visible candles, as large as row and longest number allow (6.5 to 11 pixels) | Calmer than a different size per candle |
| Full numbers (`12.3`) from 8.5 pixels; otherwise rounded ones (`12`, `.04`, `1.2k`) | A larger rounded number reads better than a tiny exact one; the readout keeps the exact values |
| Candles from about 28 to 38 pixels wide show each row's delta, and the readout adds "Δ per row" | The delta per row is the usual narrow footprint view on professional platforms; two numbers do not fit |
| Diagonal imbalances (D-058, 3 ×) in bold buyer or seller colour | The common way to show them; same rule as the engine and the Academy |
| Paler cells when numbers are written in | Coloured numbers stay readable |
| Opening zoom 58 pixels per candle (was 92) | Numbers are readable there, and more candles fit |
