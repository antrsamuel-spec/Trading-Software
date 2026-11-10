---
id: F-023
found: 2026-11-10
area: backtest
tags: [finding]
---

# F-023: Same numbers, different types, different fingerprint

Index: [[Findings]]

> **In plain words:** Two identical results got different ID codes because the computer stored one number as '5' and the other as '5.0'. Fixed.

**What:** After volume became a decimal, a backtest on freshly downloaded bars (whole-number volume) and a re-run on the same bars from the cache (decimal volume) produced different fingerprints, though every value was identical.

**Why it matters:** The fingerprint hashed raw bytes, and 5 as an integer and 5.0 as a decimal are different bytes. The reproducibility check would have reported a false difference.

**Evidence:** Failing test `test_same_window_twice_gives_identical_results`, 2026-11-10.

**Related:** [[D-047 Fingerprints hash a fixed number type]]
