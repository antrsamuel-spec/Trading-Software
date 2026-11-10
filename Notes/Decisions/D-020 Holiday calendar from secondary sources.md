---
id: D-020
date: 2026-11-09
status: active
tags: [decision]
---

# D-020: Holiday calendar from secondary sources

Index: [[DECISIONS]] · Decided 2026-11-09 · Supersedes the holidays part of [[D-009 Session definitions; holidays not modelled|D-009]]

> **In plain words:** Holiday trading hours are built in, so the program knows when the market is shut for a holiday.

**Decision:** Model CME equity holiday hours from `config/holidays.toml`, covering 2026-01-01 to 2027-12-24. Each row lists the sites that agree on it.

**Why:** Without it, Thanksgiving (2026-11-26) would show a false stale warning for five hours, and false alarms teach you to ignore the badge.

**Risk:** A wrong row can hide a real stale warning, which is the dangerous direction. CME's own page timed out every time it was tried. Rows with only one source are listed in [[Holiday Calendar]] and in [[Needs Owner]].

**Model:** closed day, early close, and CME's trade-date reassignment (Thanksgiving morning trades count toward Friday). Details: [[Holiday Calendar]]. Background: [[F-010 Holiday hour sources disagree]].
