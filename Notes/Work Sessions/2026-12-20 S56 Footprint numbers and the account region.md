---
tags: [session]
date: 2026-12-20
---

# 2026-12-20 S56 Footprint numbers and the account region

Up: [[Index]] · Phase: [[Phase 53 - Footprint Numbers]] · Decision: [[D-139 Footprint numbers from further out|D-139]] · Previous: [[2026-12-20 S55 Accounts and start page]] · Plain English: [[PE-S56 Session 56 story]]

> **In plain words:** the sign-up went live, then the footprint numbers were reworked.

- The owner sent the Supabase project address with `/rest/v1/` at the end. The local app removed it, the website build did not, so sign-up on the website failed (404). Fixed in the build; merged.
- The owner confirmed sign-up works and gave the region (eu-central-1), now in the privacy policy.
- Footprint: numbers from further out ([[D-139 Footprint numbers from further out|D-139]]).
- Final check: 517 checks: 516 passed, 1 failed. The failing one was the new delta-per-row check, which read the readout while the mouse was over an older candle whose trades were not loaded yet. The check now reads it with the mouse away; that part was re-run in the browser and both new footprint checks pass. No JavaScript errors.
