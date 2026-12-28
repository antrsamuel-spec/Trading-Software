---
id: F-119
found: 2026-12-28
area: data
tags: [finding]
---

# F-119: A missing spot market looked like a broken connection

Index: [[Findings]] · Phase: [[Phase 61 - Outside Numbers]] · Related: [[D-152 The spot market next to the contract|D-152]]

> **In plain words:** for shares and other things without a coin market, the new page would have said that the connection failed. Now it says that there is no spot market.

**What:** Binance's answer for an unknown spot symbol (400) comes without the header that lets a web page read it. The page sees only a failed request. A test with a plain program had shown the 400 and not revealed this.

**Found** on 28 December 2026 by the browser check with `TSLA SPOT`, before the page was published.

**Fixed:** the page reads Binance's list of spot markets first; the engine reads it when a request fails.

**Evidence:** `tests/test_cftc.py`, and the browser check "a market without a spot market says so".
