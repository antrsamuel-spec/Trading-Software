---
id: F-098
found: 2026-12-25
area: browser
tags: [finding]
---

# F-098: Chrome refuses the second part of a file it is still caching

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]]

> **In plain words:** pictures of ports sometimes did not load, because the browser tripped over its own cache.

**What:** a satellite picture is read in parts (range requests). If a second part of the same file was asked for while Chrome was still storing the first, the request failed with `ERR_CACHE_OPERATION_NOT_SUPPORTED`. The page said that the picture storage could not be reached, which was wrong.

**Found by:** opening the ports one after the other in a real browser. The unit tests cannot see it.

**Fix:** these requests bypass the browser's cache (`cache: "no-store"` in `world/pictures.ts`). The parts that were read stay in memory while the page is open.

**Evidence:** switching quickly between ports and pressing Sharper: every picture ready.
