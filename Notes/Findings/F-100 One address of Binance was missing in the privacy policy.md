---
id: F-100
found: 2026-12-25
area: legal
tags: [finding]
---

# F-100: One address of Binance was missing in the privacy policy

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Legal: [[LG-33 Security headers and rate limits|LG-33]]

> **In plain words:** the privacy policy named Binance, but not the address from which past trades are loaded. A test now compares all addresses.

**What:** `data.binance.vision` was allowed by the security header and used since [[D-094 Direct connections, consent first, new legal model|D-094]], but the policy did not write it down. The recipient (Binance) was named.

**Fix:** the address is in the privacy policy 2.20. `tests/test_legal.py` now collects every address in the interface's code. Each must be allowed by the security header, and each allowed address must be in the policy.

**Evidence:** the test failed first, then passed.
