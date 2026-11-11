---
tags: [plain-english]
---

# The strategy builder

Up: [[Plain English Index]] · Previous: [[PE-19 Robustness]] · Next: [[PE-21 Portfolios]]

## What it is

Build your own strategy without code. You pick indicators from a searchable list (162 choices: moving averages, RSI, MACD, Bollinger Bands, ADX, VWAP, candle patterns, time of day, order flow and more) and combine them into rules like "RSI is below 30" or "close crosses above the 50-bar EMA".

## The stages, top to bottom

1. **When to trade:** conditions that must hold before any entry (for example: only above the 200-bar average, only 9:00-11:00).
2. **Long entry:** when to buy.
3. **Short entry:** when to sell short.
4. **Exit rules:** when to close, plus whether an opposite signal flips the position.
5. **Stops, targets, trailing stop:** automatic protection for every trade.
6. **Position sizing:** a fixed size, or a size based on how much you risk.
7. **Risk limits:** close after N bars, a daily loss limit, a maximum number of entries per day.
8. **Save, backtest, optimize.**

Each stage can hold as many rules as you want. "ALL" means every rule must be true; "ANY" means one is enough.

## In a rule

- Type in the box to search ("boll up" finds Bollinger upper band).
- Each indicator shows its settings (period, source...).
- **bars ago** uses an earlier value (1 = the previous bar).
- **×** multiplies it (1.01 = 1% above).
- Or compare with a plain number.

## Safety

Every indicator is tested to make sure it never uses future prices, and every backtest of a builder strategy checks this again and shows "Look-ahead check passed".

## Where strategies are saved

In the project's `strategies` folder, one file each. Two examples are included. Built strategies are hypotheses to test, not advice.

Technical: [[D-066 Builder indicators are precomputed, guarded by two checks|D-066]], [[D-067 Saved strategies live in the project's strategies folder|D-067]], [[D-068 Strategy definition format - stages, rules, operands|D-068]], [[Indicator Catalogue]]
