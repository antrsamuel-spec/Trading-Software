---
id: F-024
found: 2026-11-10
area: data
tags: [finding]
---

# F-024: Binance's live trade feed is slow

Index: [[Findings]]

> **In plain words:** Downloading the last hour of Bitcoin trades one page at a time takes almost 4 minutes, while a whole day's file takes 4 seconds, so the program uses files wherever possible.

**What:** One busy hour of BTC through the live endpoint took 246 requests and 223 seconds (245,982 merged trades). A whole day's file took 3.6 seconds.

**Why it matters:** The first design fetched whole hours live and stalled. Live windows are now capped at 30 new minutes; past days use files.

**Evidence:** Timed probe, 2026-11-10.

**Related:** [[D-043 Trade data - exact daily files, approximate live feed]]
