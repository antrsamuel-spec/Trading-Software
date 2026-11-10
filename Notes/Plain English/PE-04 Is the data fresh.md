---
tags: [plain-english]
---

# Is the data fresh?

Up: [[Plain English Index]] · Previous: [[PE-03 Where the prices come from]] · Next: [[PE-05 Trading hours and holidays]]

## The rule

Prices on screen must be **no more than 60 minutes behind the market**. Old prices shown as if they were current could mislead you into a bad decision.

## The badge

The coloured label at the top right of the chart always shows two things:

- **data as of**: the time of the newest price on screen
- **staleness**: how many minutes behind the market that is

**Green FRESH** means within 60 minutes. **Red STALE** comes with a banner across the page.

## "Behind the market", not "behind the clock"

On Sunday morning, Friday's closing price is the newest price that exists, because the market is shut. So it counts as fresh. Staleness is measured from the last moment the market was open. Holidays are handled the same way ([[PE-05 Trading hours and holidays]]).

## Keeping the hourly chart honest

An hourly bar is only finished at the end of the hour. Showing finished bars only, the hourly chart could look nearly an hour old. So the hour still in progress is drawn **faded**, built from finished 5-minute bars, and labelled PROVISIONAL. It's for looking only; backtests never use it.

## If the program can't reach its own server

The badge turns red and says UNKNOWN, rather than silently showing whatever was last on screen.
