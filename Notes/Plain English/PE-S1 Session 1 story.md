---
tags: [plain-english, story]
date: 2026-11-09
---

# Session 1 story: building the chart

Up: [[Plain English Index]] · Technical version: [[2026-11-09 S1 Phase 1 build]]

**Goal:** a working price chart for futures, with prices saved locally and an honest "how old is this data" badge.

## What happened

1. **Research first.** Before writing code, the facts were checked: trading hours, when contracts are swapped, and how much history Yahoo gives. The swap rule I had in mind turned out to be **outdated**; the exchange changed it in 2022.
2. **Watching Yahoo closely.** Real downloads showed Yahoo's newest bar keeps changing for minutes, and that asking for too much history silently returns nothing. The program was designed around both.
3. **Building.** Downloading, saving, gluing contracts together without fake jumps, the web server and the chart page.
4. **Testing.** 128 automatic tests. They found a real bug: saved files lost their bookkeeping notes when re-read. Fixed.
5. **Checking the screen.** A robot browser clicked through the page: all 19 checks passed. Prices shown were compared with a separate Yahoo download: **1,911 bars, zero differences**.

## Things you were told to know

- The brief said ES's point value was $12.50; that's the value of one **tick**. A point is $50.
- Yahoo's default series isn't adjusted for contract swaps.

**Outcome:** Phase 1 complete; stopped for your review.
