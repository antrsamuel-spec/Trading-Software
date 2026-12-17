---
tags: [work-session]
date: 2026-11-10
---

# 2026-11-10 S4: Phase 3 build

Up: [[Index]] · Previous: [[2026-11-10 S3 Phase 2 build]] · Plain version: [[PE-S4 Session 4 story]]

> **In plain words:** the footprint chart was built, with free crypto data.

**Owner's request:** no budget for paid data; use crypto (BTC and ETH) for order flow.

**Done:** [[Phase 3 - Footprint Design]]. Decisions [[D-039 Crypto order flow from Binance's free data|D-039]] to [[D-047 Fingerprints hash a fixed number type|D-047]].

**Bugs found and fixed:**
- [[F-023 Same numbers, different types, different fingerprint|F-023]]
- [[F-024 Binance's live trade feed is slow|F-024]]: stalled design, redesigned
- [[F-025 Merged trades don't match bars - per-fill files do|F-025]]
- [[F-026 A browser check read Bitcoin's close as 5|F-026]]
- One rule under-tested (upgrade of approximate data); test strengthened

**Branch:** `phase-3-footprint`, built on `phase-2-backtester` (whose pull request was still unmerged).

**Verification:** [[2026-11-10 S4 Verification]] · **Open items:** [[Needs Owner]]
