---
id: F-081
found: 2026-12-16
area: data
tags: [finding]
---

# F-081: October 2025 US prices were never published

Index: [[Findings]] · Phase: [[Phase 40 - World Economy]]

> **In plain words:** one month is missing in the official US price history, so one yearly figure cannot be calculated. The app says so instead of passing over it.

**What:** the Bureau of Labor Statistics has no consumer price index for October 2025. The yearly change for October 2026 therefore does not exist. The first version showed September's value as the month "before" November without saying so.

**Fix / consequence:** comparisons go by month, never by position in the list. If the value before is older than a month, its month is named ("Sept 2026: 3.7 %").

**Evidence:** answer of the bureau's public API on 2026-12-16; tests in `economy.test.ts`.
