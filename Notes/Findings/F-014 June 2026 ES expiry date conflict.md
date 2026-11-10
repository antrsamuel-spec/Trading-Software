---
id: F-014
found: 2026-11-09
area: contracts
tags: [finding]
---

# F-014: June 2026 ES expiry date conflict

Index: [[Findings]]

> **In plain words:** Two sources disagree on the June 2026 expiry date because of the Juneteenth holiday.

**What:** One source gives June 2026 expiry as Friday June 19; another as Thursday June 18, because of the Juneteenth holiday.

**Why it matters:** Roll dates are unaffected. Phase 2 must not assume expiry always falls on the third Friday.

**Evidence:** investingLive and FuturesHive, read 2026-11-09.

**Related:** [[D-008 Roll on the Monday before the third Friday]]
