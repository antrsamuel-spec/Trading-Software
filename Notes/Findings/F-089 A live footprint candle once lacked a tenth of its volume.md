---
id: F-089
found: 2026-12-17
area: orderflow
tags: [finding]
---

# F-089: A live footprint candle once lacked a tenth of its volume

Index: [[Findings]] · Phase: [[Phase 46 - Professional Design]] · Related: [[F-086 A half-loaded footprint candle looked complete|F-086]]

> **In plain words:** once, eight seconds after a minute ended, the footprint showed less volume for that minute than Binance did. It happened in one of three full checks; the cause is not known yet.

**What:** BTC 1m, the candle just finished: own volume 48.477 and delta −10.743; Binance's candle 53.548 and −14.576 (about 10% missing).

**Found by:** the third full `ui_check.mjs` run of Phase 46 ("a finished candle's volume and delta match Binance's candle"). The two runs before and the Phase 45 runs passed.

**Fix / consequence:** none yet. Phase 46 changed no data or engine code. Likely cause, not proven: Binance's trade list lagged eight seconds after the minute, and a candle then counted as finished was not loaded again. Next step: repeat the comparison after 30 and 60 seconds as well, to see whether the candle catches up.

**Later:** the full check of Phase 47 (2026-12-20) passed; the candle matched Binance exactly. Still open, because the cause is not known.

**Evidence:** `ui_check.mjs` output, 2026-12-17.
