---
tags: [plain-english]
---

# Futures, contracts and rolls

Up: [[Plain English Index]] · Previous: [[PE-01 What this project is]] · Next: [[PE-03 Where the prices come from]]

## What a futures contract is

A **futures contract** is an agreement to buy or sell something at a set price on a set future date. For ES, the "something" is the value of the S&P 500 index. People trade these contracts all day; the price moves with the stock market.

## Ticks and points

Prices move in fixed steps called **ticks**. For ES one tick is 0.25 points and is worth **$12.50**, so one full point is worth **$50**. (The original project brief mixed these two up; see [[F-003 ES $12.50 is the tick value, not the point value]].)

## Why there are several contracts

Each contract has an end date. ES has four a year: March, June, September and December. Most trading happens in the one closest to expiry, called the **front month**.

## Rolling

Shortly before a contract expires, traders switch to the next one. That switch is called a **roll**. For ES the exchange's rule is the Monday before the third Friday of the expiry month (for example 14 December 2026).

## The problem with rolls on a chart

The next contract usually trades at a slightly different price, say 67 points higher. If you simply glue the two price histories together, the chart shows a sudden 67-point jump that **never happened to anyone holding a contract**.

Two fixes are used here:

- **Back-adjusting:** shift all the older prices by that difference, so the glued line has no fake jump. The "Yahoo contracts" and "Databento" sources do this.
- **Marking:** Yahoo's default series isn't adjusted, so the chart puts a warning arrow where its known jumps are, saying "NOT a real move".
