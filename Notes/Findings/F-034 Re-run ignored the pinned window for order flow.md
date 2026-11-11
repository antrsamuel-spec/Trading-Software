---
id: F-034
found: 2026-11-10
area: api
tags: [finding]
---

# F-034: Re-run ignored the pinned window for order flow

Index: [[Findings]]

> **In plain words:** 'Re-run on the same data' could have used different days for order-flow tests; fixed before release.

**What:** The order-flow loader read only the number of days, not the start and end the re-run button sends.

**Fix / consequence:** Pinned windows now map to exactly the same whole days; today is refused. Test added; browser check shows 'Identical'.

**Evidence:** Found while wiring the UI, 2026-11-10.
