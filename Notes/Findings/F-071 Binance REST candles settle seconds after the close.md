---
id: F-071
date: 2026-12-02
tags: [finding, data, binance]
---

# F-071: Binance's REST candles settle about 3 seconds after the close

Index: [[Findings]] · Found 2026-12-02 · Used by: [[D-099 Live candles and the live screen|D-099]]

> **In plain words:** for a few seconds after a candle closes, Binance's download still gives unfinished numbers. The live feed is right at once.

Measured on two BTCUSDT 1-minute candles: the stream's final candle came after 0.2-0.3 s. The REST answer 2 s after the close was wrong both times (volume 191.949 instead of 192.434; 106.492 instead of 108.834). From 4 s on it was equal. An earlier browser check also differed when asking about 4 s after the close.

**Consequences:**
- Live candles never let a download replace a final candle from the stream, and ask again after 6 s.
- The engine could briefly keep such a candle (replaced by the next refresh, about a minute later; days are only final after a margin). The Binance adapter now ignores the newest candle for 10 s after its close.
