---
tags: [session]
date: 2026-12-16
---

# 2026-12-16 S44 Options and risk

Up: [[Index]] · Phase: [[Phase 42 - Options and Risk]] · Decision: [[D-127 Options and stress tests in the browser|D-127]] · Plain English: [[PE-S44 Session 44 story]]

> **In plain words:** options and stress tests came to the terminal.

- Phase 40 was already merged (pull request 49); branched `phase-42-options-risk` from `main`.
- Measured Deribit's live stream: about one message a second with the volatility of all options of a coin.
- Looked up the largest moves of Bitcoin and Ether since 2019 and chose the episodes from them.
- Full browser check: third run 420 of 420 passed, no browser errors. Run 1: 418 passed, 2 failed (two checks that count bright pixels on live charts; they passed unchanged in runs 2 and 3, so probably live data, cause not proven). Run 2: 418 passed, 2 failed (a real older error, F-083, fixed; and a check that read the economy table before the exchange rates had arrived, corrected). US figures were not checked: the 25 daily questions of the US statistics bureau were used up.
- Unit tests: 808 Python and 271 frontend tests passed (34 new)
- A failed check led to an older error in the live trade list: [[F-083 A live trade could be stored twice|F-083]].
