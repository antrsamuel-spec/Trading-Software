---
id: F-025
found: 2026-11-10
area: data
tags: [finding]
---

# F-025: Merged trades don't match bars - per-fill files do

Index: [[Findings]]

> **In plain words:** The first data file grouped several trades under one timestamp, which put a few trades in the wrong 5-minute bar. A different free file lists every single trade, and with it every number matches Binance's own bars exactly.

**What:** Footprints built from Binance's merged aggTrades disagreed with Binance's own 5-minute bars on 26 BTC bars' volume and 81 bars' trade count in a day. The volume differences cancelled between neighbouring bars and summed to zero: fills near bar edges were filed in the next bar. Counting fills from id ranges overcounted because fill ids have gaps. Built from the per-fill 'trades' files instead, all 288 bars matched exactly on volume, buy volume, trade count, open, high, low and close, for BTC (1,811,143 fills) and ETH (2,915,042 fills).

**Why it matters:** Exact agreement with an independent source is the strongest evidence the footprint is right. The free live feed only offers merged trades, so live footprints are labelled approximate.

**Evidence:** `scripts/verify_footprint.py` on 2026-11-08, both coins.

**Related:** [[D-043 Trade data - exact daily files, approximate live feed]]
