---
tags: [reference, backtest]
---

# Fill Rules

Up: [[Index]] · Decision: [[D-030 Fill rules]] · Plain version: [[PE-08 How pretend trades get filled]] · Code: `src/tradinglab/backtest/engine.py`

> **In plain words:** how the app decides at what price a pretend order would have been carried out.

## Timing

`on_bar` runs after bar i closes and sees bars 0..i only. Its orders are tried on bar i+1 only; anything unfilled is cancelled. Orders returned on the last bar never fill.

## Order of events inside bar i+1

1. Market orders, in submission order, at the open ± slippage.
2. The position's protective stop, if price gapped or traded through it.
3. Resting **stop** orders, then **limit** orders.
4. After any fill in step 3 that set a protective stop, that stop is checked against the same bar.

| Order | Triggers when | Fill price | Slippage |
|---|---|---|---|
| Market buy/sell | Always | Open | 1 tick against you |
| Limit buy at L | Low **below** L (touching is not enough) | L, or the open if it gapped below | None |
| Limit sell at L | High **above** L | L, or the open if it gapped above | None |
| Stop buy at S | High reaches S | S, or the open if it gapped above | 1 tick |
| Stop sell at S | Low reaches S | S, or the open if it gapped below | 1 tick |
| Protective stop | As stop sell (long) or stop buy (short) | As stops | 1 tick |

## Payments

Since engine 1.4.0 ([[D-146 Splits and payments count everywhere|D-146]]). Funding and dividends of the contract, as the exchange booked them.

| When | Whose |
|---|---|
| At the opening of a bar | The position held before the orders of that opening. A new entry does not pay, an exit at this opening still does |
| Inside a bar | The position after the orders at the opening, even if a stop closes it later in the bar |

Amount: − quantity × price at the opening of the bar × rate (long positive, short negative). A dividend is a payment with a minus rate: shorts pay, longs receive. The sum stands in the trade, in the equity of that bar and in the metric "Funding".

## Tick grid

ES trades in 0.25 steps, so every level is snapped onto the grid in the worse direction for you:

- Buy limits round down; sell limits round up.
- Buy stops round up; sell stops round down.
- Protective stops round away from the entry.

## Other rules

- `reduce_only` orders can only shrink a position; they are clipped or skipped.
- `stop_distance` on an entry sets the protective stop at fill ± distance; it moves with each new entry and clears when flat.
- Commission is charged per contract per side; a round trip of 1 contract costs 2 × commission.
- A position open on the last bar is closed at its close, with slippage and commission ([[D-037 Open positions closed at the end of the data|D-037]]).
