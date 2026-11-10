---
id: F-004
found: 2026-11-09
area: contracts
tags: [finding]
---

# F-004: CME roll rule is the Monday before the third Friday

Index: [[Findings]]

> **In plain words:** The exchange changed its rule for when traders switch contracts; the current one is used.

**What:** CME's published roll date for equity index futures is the Monday before the expiry month's third Friday (2026: Mar 16, Jun 15, Sep 14, Dec 14). The older "8 days before expiry" Thursday rule still appears in many guides. A DTN notice records a change effective 2022-06-12.

**Why it matters:** Using the old rule would roll on the wrong day. Rolls before mid-2022 may have followed a different rule.

**Evidence:** investingLive 2026-06-15 and FuturesHive 2026-10-05, both quoting CME. CME's page itself timed out.

**Related:** [[D-008 Roll on the Monday before the third Friday]]
