---
id: D-126
date: 2026-12-16
status: active
tags: [decision, terminal, data]
---

# D-126: World economy from official sources

Index: [[DECISIONS]] · Plain English: [[PE-57 The world economy on one screen]] · Phase: [[Phase 40 - World Economy]] · Legal: [[LG-43 Economic data - legal check|LG-43]] · Previous: [[D-125 Coin pages and comparisons|D-125]]

> **In plain words:** interest rates, inflation, US figures, government bond yields and exchange rates come straight from the offices that publish them.

**Functions:** ECON (all economies), COUN (one), ECST (US figures), GC (yield curves), FX (currencies). The calendar (ECO and News tab) was extended instead of doubled (D-124): results of past events, and the dates of the ECB, the Bank of England and the Bank of Japan.

| Data | Source | Why |
|---|---|---|
| Key rates, inflation, debt, house prices, currency strength | BIS | About 40 central banks in one place, fast, free use if named |
| Euro yields | ECB | Official; its server needs 10 to 40 seconds, so answers are kept six hours |
| Exchange rates | Frankfurter (ECB reference rates) | The same numbers as the ECB, in a third of a second |
| US inflation, jobs, pay | Bureau of Labor Statistics | Official, minutes after the release. 25 questions a day per connection, so answers are kept in the browser |
| US yields | US Treasury, passed on by this site | The Treasury does not let other pages read its file |

**Rules:**
- A change over a year is left out if the month to compare with was never published ([[F-081 October 2025 US prices were never published|F-081]]); an older "before" names its month.
- "Unchanged" after a rate decision is only said ten days later, because new rates start and arrive late.
- Once the labour bureau says its 25 questions are used up, the app asks nothing for two hours, also after a reload. Found when repeated test runs used them up.
- A key rate older than 90 days is greyed with its month and not used in calculations.
- Daily values carry the date only, the same in every time zone.

**Not chosen:** World Bank (its API terms ask for agreements with users), DBnomics (US prices were nine months old, yields several days), FRED (no browser access; needs a key).

**Not done:** economic growth, unemployment outside the US, forecasts (sold, not free), live exchange rates. Binance lists three currency perpetuals on 18 December 2026 (EURUSD, GBPUSD, USDJPY); they could make FX live later.
