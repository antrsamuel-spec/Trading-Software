---
id: D-009
date: 2026-11-09
status: partly-superseded
tags: [decision]
---

# D-009: Session definitions; holidays not modelled

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Each price bar is labelled day session or overnight session by the time it starts.

**Decision:** See [[Sessions]]. Bars are classified by their open time only.
**Why:** A holiday calendar needs either another dependency or a table to maintain, and wrong entries would suppress real warnings. Without one, the failure mode is an extra warning, which is the safe direction.
**Limits:** A 1h bar opening at 08:00 CT is labelled overnight though its second half is RTH. Yahoo also gave 20 hourly bars aligned to :30, all on 5 holiday-shortened sessions; they are stored as received.

**Update 2026-11-09:** Holidays are now modelled. See [[D-020 Holiday calendar from secondary sources|D-020]]. The rest of this decision still applies.
