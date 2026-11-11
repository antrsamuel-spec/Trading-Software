---
tags: [plain-english]
---

# Gamma levels (estimates)

Up: [[Plain English Index]] · Previous: [[PE-16 Risk management]] · Next: [[PE-18 Order-flow strategies]]

## The idea

Options are bets on where a price will go. The companies that sell them (dealers) usually **hedge** by buying or selling the underlying asset as the price moves. **Gamma** measures how much that hedging changes per move.

If dealers hedge a lot near certain prices, those prices can act like **magnets or walls**. Many traders watch:

- **Call wall:** the strike with the most call gamma, often treated as resistance.
- **Put wall:** the strike with the most put gamma, often treated as support.
- **Zero gamma:** the price where dealer hedging flips from calming the market to amplifying moves.

## Why everything says ESTIMATE

Nobody publishes who actually holds the options. The calculation **assumes** dealers own the calls and sold the puts. If that is wrong, the levels are wrong. Treat them as a rough map, never as a signal. This is research, not trading advice.

## Where the data comes from

Deribit, the largest crypto options exchange, publishes its full options list for free. So this works for **Bitcoin and Ethereum**. ES options data costs money, so ES says "Options data not configured".

## How to use it

Chart tab -> tick **Gamma levels (estimate)**. Dashed lines appear on the chart; below it, a bar per strike shows put gamma (red, left) and call gamma (green, right).

Technical: [[D-052 Gamma levels from Deribit's free options data, crypto only|D-052]], [[D-053 Gamma model and its assumptions|D-053]]

## Saving history for later

While the app runs, it saves the options data once an hour (about 44 KB each time). Under the gamma panel you can see how many hours are saved. After a few months, those saved hours make it possible to test whether the levels ever mattered. To keep saving while the app is closed, schedule `scripts/record_gamma.py` hourly in Windows Task Scheduler (optional). Technical: [[D-061 Record gamma snapshots hourly|D-061]]
