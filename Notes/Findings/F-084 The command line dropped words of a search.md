---
id: F-084
found: 2026-12-16
area: terminal
tags: [finding]
---

# F-084: The command line dropped words of a search

Index: [[Findings]] · Phase: [[Phase 43 - Screener, Notes and Files]] · Earlier: [[D-123 Terminal with a command line|D-123]]

> **In plain words:** `N BITCOIN OR CRYPTO` searched only for "bitcoin". The word "crypto" was thrown away. Fixed.

**What:** the command line ignores words that people type out of habit, such as "crypto", "perp" or "go". It did so everywhere, also among words to search for. In the code since Phase 37. A second one of this kind: `NOTE ALL` took ALL for the coin with that ticker.

**Found by:** looking at a screenshot: the search box said "BITCOIN OR -TRUMP". The browser check had passed, because it only looked at the headlines.

**Fix / consequence:** after N and NOTE every word counts. `ALL NOTE` is the coin, `NOTE ALL` every note. The browser check now compares the text in the box.

**Evidence:** tests "reads market and function in either order" in `terminal.test.ts`.
