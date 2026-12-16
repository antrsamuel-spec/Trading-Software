---
id: F-083
found: 2026-12-16
area: live screen
tags: [finding]
---

# F-083: A live trade could be stored twice

Index: [[Findings]] · Phase: [[Phase 42 - Options and Risk]] · Earlier: [[D-099 Live candles and the live screen|D-099]]

> **In plain words:** when the live trade list opened, a trade that arrived at just that moment could be counted twice and leave stuck rows in the list. Fixed.

**What:** the list of trades already received was made before the reply with the newest 1,000 trades had been read completely. A live trade arriving in between was in both and was stored twice. It counted twice in the ladder's Bought or Sold column and in trade-count candles; two rows with the same key also leave old rows in the list. In the code since Phase 16 (2 December 2026).

**Found by:** the browser check "small trades can be hidden": five times the same $171 trade although trades under $10,000 were hidden. That check had passed in the earlier runs; it depends on the moment.

**Fix / consequence:** the comparison is made after the reply has been read. The same feed serves the live screen and the terminal's trade list. Backtests never used it.

**Evidence:** the new test in `live.test.ts` gave trades 1, 2, 3, 3 before the fix and 1, 2, 3 after it. That this caused the stuck rows in the browser is a conclusion from the code; it was not caught in the act.
