---
id: D-146
date: 2026-12-25
status: active
tags: [decision, backtest, data]
---

# D-146: Splits and payments count everywhere

Index: [[DECISIONS]] · Plain English: [[PE-76 Stocks, gold and oil around the clock]] · Phase: [[Phase 59 - Every Market]] · Findings: [[F-110 The ordinary backtest left funding out|F-110]], [[F-111 Prices before a share split were not converted|F-111]] · Extends: [[D-030 Fill rules|D-030]] · Reference: [[Fill Rules]]

> **In plain words:** a test now pays and receives what was really paid while a position was open, and an old share price is shown on today's scale.

| Choice | Why |
|---|---|
| Every payment of a contract (funding and dividends) is loaded with the candles and booked by the engine, version 1.4.0 | A result without them can be wrong by more than the profit |
| A payment at the opening of a candle belongs to the position held **before** the orders of that opening; one inside a candle to the position after them | The careful reading: a new position does not collect a payment at its first second, one that is being closed still pays |
| Payments are part of the net result, the equity curve, every ratio and the list of trades. Column and line "Funding" show them | Otherwise two numbers on one page would disagree |
| If they cannot be loaded, the test runs without them and says so in its warnings | A silent zero would be a wrong number |
| In the test of higher costs, funding is not multiplied | Nobody pays more funding because their orders are slow |
| Splits are in a file with their source (`config/splits.toml`). Prices, sizes, trades and open interest before them are converted when they are read; the stored copy stays as Binance delivered it | One place to correct. A mistake in the table never damages stored data |
| A split that is not in the file yet is recognised in the candles: a pause of more than an hour and a price that differs by a whole number | The table is only as new as the last look |
| Results of older versions are not comparable; the fingerprint contains the engine version | [[D-036 Reproducibility fingerprint and pinned re-runs|D-036]] |

**Limits:** the contract's own price is used instead of the mark price (the difference is a few hundredths of a percent of the payment). Payments of the last ten minutes are left out, because Binance publishes them a little late.
