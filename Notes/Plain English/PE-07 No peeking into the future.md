---
tags: [plain-english]
---

# No peeking into the future

Up: [[Plain English Index]] · Previous: [[PE-06 What a backtest is]] · Next: [[PE-08 How pretend trades get filled]]

## Why it matters

In a replay, all of history already exists inside the computer. If a strategy could look even one bar ahead, it would "know" whether the price is about to rise and would look amazing in testing, then fail in real life. This mistake is called **look-ahead bias**, and it is one of the most common ways backtests lie.

## The three protections

**1. Strategies only see the past.** At each bar, the strategy gets a view of prices that physically stops at the current bar. Asking for the next one gives an error.

**2. Decisions take effect on the next bar.** A strategy decides after a bar has finished. Its order is filled at the **next** bar's opening price, never at the price it just looked at.

**3. A double-check that scrambles the future.** The program runs each strategy three ways: normally, with the future deleted, and with the future flipped upside down (every rise becomes a fall). Every decision made before that point must come out identical all three times. If changing the future changes an earlier decision, something leaked.

## What went wrong along the way (and was fixed)

- The first version accidentally left a **hidden back door**: the strategy's view of the past still held a link to all the data, future included. Found and closed before anything used it ([[F-015 NumPy slices expose the full array through base|F-015]]).
- The first double-check only deleted the future, which turned out to miss a strategy peeking exactly one bar ahead. Flipping the future fixed that ([[F-016 Truncating the future misses one-bar peeks|F-016]]).

## The one thing no check can catch

A strategy deliberately written to read prices from somewhere else entirely. That can only be ruled out by reading its code.
