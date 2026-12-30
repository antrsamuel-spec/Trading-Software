---
id: D-191
date: 2026-12-29
status: active
tags: [decision, display, time]
---

# D-191: times start on the computer's own zone, and any zone can be found

Index: [[DECISIONS]]

> **In plain words:** the app now shows times in your own clock's zone without being asked, and you can type a city to pick another.

## Decided
- The default is the computer's own zone (it was Chicago). The choice is kept in this browser (`zone.v1`) and is part of a backup.
- The button at the top right shows the zone's short name and city. Pressing it offers Berlin, UTC, London, New York, Chicago, Singapore and Tokyo; typing finds any zone the browser knows.
- Data stays stored in UTC (D-012). Days that belong to the exchange (daily candles, "per day" sums) still start at midnight UTC.

## Why
Brief item 33. The owner is in Germany, and Chicago time meant doing sums for every candle.
