---
tags: [session]
date: 2026-12-28
---

# 2026-12-28 S64 Outside numbers

Up: [[Index]] · Phase: [[Phase 61 - Outside Numbers]] · Decisions: [[D-150 Another market as a measure|D-150]], [[D-151 Futures positions count from their publication|D-151]], [[D-152 The spot market next to the contract|D-152]] · Previous: [[2026-12-25 S63 Edge lab]] · Plain English: [[PE-S64 Session 64 story]]

> **In plain words:** a rule can now look beyond its own chart: at a second market, at the futures positions of the US regulator, and at the spot market. In our tests none of it predicted prices by itself.

- Third part of the programme that the owner asked for on 25 December 2026.
- The work on the CFTC reports turned mostly on one question: when did anybody know this? Reports of the shutdown weeks of 2025 came up to seven weeks late.
- The study's questions were written down before the data was loaded ([[F-118 What our tests of outside numbers say|F-118]]).
- The browser check found two real faults before anything was published: a share without a spot market looked like a broken connection ([[F-119 A missing spot market looked like a broken connection|F-119]]), and the spot lesson's tour depended on which market was open.
- 1,062 Python tests, 1,060 in the browser's Python (2 skipped), 522 interface tests: all passed. Browser check: 689 checks, 688 passed; the one failure was fixed and checked again on its own.
