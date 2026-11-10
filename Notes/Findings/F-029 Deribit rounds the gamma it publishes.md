---
id: F-029
found: 2026-11-10
area: verification
tags: [finding]
---

# F-029: Deribit rounds the gamma it publishes

Index: [[Findings]]

> **In plain words:** Deribit shows gamma rounded to 5 decimals, so for Bitcoin it often shows 0.00001 or 0 where the true value is in between.

**What:** Comparing our gamma with Deribit's on 12 BTC options gave 'gaps' up to 47%, all within half a rounding step (0.000005). ETH, whose gammas are larger, matched within 0.41%.

**Fix / consequence:** The verification script now allows for the rounding; both currencies pass.

**Evidence:** `python scripts/verify_gamma.py BTC 12`, 2026-11-10.
