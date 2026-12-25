---
id: F-106
found: 2026-12-25
area: data
tags: [finding]
---

# F-106: Option trades of a break could be missing

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Builds on: [[F-103 A page waited up to an hour after a source failed|F-103]]

> **In plain words:** after a pause of some hours, trades from the time in between could be missing in the sums without a word. Now every gap is filled, and until then the page says that it is loading.

**What:** GEX needs the option trades of the past hour, FLOW those of the past day. Whoever looked at GEX, did something else for two hours, came back to GEX and then opened FLOW got a day with an hour missing in it. The same could happen when the connection broke and the first question after it failed. FLOW showed its sums as if they were complete.

**Cause:** after a break the app asked for everything since its last trade, but at most for the hour the page needed. It did not remember that the time before that was unknown.

**Fix** (`options/flow.ts`):
- The app keeps two moments between which nothing is missing, and fills every gap from the second one.
- After a break of more than 90 seconds the pages say "loading" until the gap is filled.
- Trades between the first answer and the start of the live connection are asked for as well.
- While there is no live connection, the trades are asked for about once a minute. A connection that no longer answers, as after the computer slept, is replaced. The same now holds for the connection that brings the volatilities.
- An answer may have any number of pages. Before, a very busy day would have been cut off after 12,000 trades.

**A second fault nearby:** the tile "Hedging, 30 min" of GEX took the price of 30 minutes ago from the last trade before that. For Bitcoin there is one every few seconds; for Tron there are about 70 trades a day, so that price could be hours old. It now comes from the exchange's own index.

**Evidence:** seven tests in `optionFlow.test.ts`: coming back after hours, a failure during a break, no connection at all, a connection that no longer answers.

**Found by:** reading the new code once more before the end of the phase.
