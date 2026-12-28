---
id: D-150
date: 2026-12-27
status: active
tags: [decision, research]
---

# D-150: Another market as a measure

Index: [[DECISIONS]] · Plain English: [[PE-78 Looking outside the chart]] · Phase: [[Phase 61 - Outside Numbers]]

> **In plain words:** a rule can now look at a second market, for example "only buy while Bitcoin is strong". The second market is read at the same moment as your own, never later.

| Measure | Says |
|---|---|
| Change % over N candles | what the other market just did |
| % above its average of N candles | whether it is in good or bad shape |
| Ahead of another market | which of the two was stronger |
| Link (correlation) | whether they move together |
| Distance from another market | whether the pair is stretched |

| Choice | Why |
|---|---|
| The market is named inside the rule (BTC, ETH, XAU …) | One rule can use several, and a saved strategy says by itself what it needs |
| Same source, same candle length, same window as the rule's own market | Nothing else would be a fair comparison |
| The look-ahead check also changes the other market's prices | A rule that peeked into the second market would otherwise pass |
| A market that cannot be loaded stops the test with a message | A silent gap would look like "the condition was never true" |
