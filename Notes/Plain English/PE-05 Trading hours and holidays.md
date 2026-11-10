---
tags: [plain-english]
---

# Trading hours and holidays

Up: [[Plain English Index]] · Previous: [[PE-04 Is the data fresh]] · Next: [[PE-06 What a backtest is]]

All times here are Chicago time, where the exchange (CME) is based.

## Nearly round the clock

ES trades from **Sunday 5 pm to Friday 4 pm**, with a one-hour break every weekday from 4 pm to 5 pm.

## Day session and overnight session

- **Regular hours (RTH):** 8:30 am to 3 pm, when the US stock market is open. Usually the busiest time.
- **Overnight (ETH):** everything else.

On the chart, overnight periods have a **blue-grey background**; regular hours are plain.

## The "trading day" starts the evening before

Monday's trading day begins on Sunday at 5 pm. This matters when the program groups results by day.

## Holidays

On some holidays the exchange closes early or not at all (Thanksgiving: trading stops at noon). The program has a holiday table for 2026 and 2027, so it knows the market is shut instead of calling the data stale.

**Caveat:** the exchange's own website couldn't be reached, so the table comes from three other websites that agree with each other. A few rows have only one source and are listed in [[Needs Owner]] to check.
