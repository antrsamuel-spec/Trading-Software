---
id: F-073
date: 2026-12-02
tags: [finding, data, news]
---

# F-073: Newsroom posts are live and free, but later than the price

Index: [[Findings]] · Found 2026-12-02 · Used by: [[D-101 News tab and alerts|D-101]] · Corrects: [[F-072 No free news feed can be used from the browser|F-072]]

> **In plain words:** there is a free live news source after all. But the price moved about seven minutes before the first post.

**Source:** newsrooms post to the Bluesky network. Its stream and public API can be read from a browser without a key. Measured delay of the stream: about 0.6 to 0.7 s (345 to 375 posts, one sample per server).

**Test: Nvidia brings back its chief executive, 2026-11-23 (UTC).** Posts of 17 accounts compared with Binance NVDAUSDT one-minute candles.

| Time | Event | Price |
|---|---|---|
| 13:55 | Jump starts | 136.22 to 149.10 within the minute |
| 13:56, 13:57 | Next two minutes | close 153.89, 155.35 |
| 14:02:30 | First post (NBC News) | 158.73 to 161.84 in that minute |
| 14:08 to 14:22 | CNN, WSJ, FT, Reuters, CNBC, Bloomberg, NYT | 157.85 to 165.69 |

**Alert limits tried on past data:**
- News rules: 17 alerts in 13.8 days over 10 sources (the app uses 15 sources).
- Price moves over 21 days (one-minute candles, high or low against the open, 30 minutes between alerts): coins at 2 %: 18; funds at 1 %: 4; stocks at 2.5 %: 24. About 2 a day. The app compares prices across any 60 seconds, so its real count will be somewhat higher.
