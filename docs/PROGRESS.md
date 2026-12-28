# Progress of the OBRIUM programme

> **In plain words:** where the work stands, so that a new session can carry on.

- Brief: `docs/OBRIUM-BRIEF.md` (the owner's text; not in git, the repository is public).
- Branch: `obrium-0-audit` (documents only, not pushed).
- Done: B1 — `ARCHITECTURE.md`, `AUDIT-CHECK.md`, plan proposed.
- **Waiting for the owner's OK. No code may change before it.**
- Rules added by the brief: ask before pushing, deploying, deleting a feature, adding a large dependency or changing stored data formats; one commit per item with its number.

## Proposed plan

**Phase 0, rename** (branch `phase-0-obrium`): one config for name and imprint; rename everywhere; keep reading `trading-research-backup` files (test with an old file); legal versions and dates; new logo; list of German imprint and privacy duties; how to rename on Vercel.

**Phase 1, trust** (branch `phase-1-trust`), in this order:

| Step | Item | Plan | Done when |
|---|---|---|---|
| 1 | 30 | Script that compares what the screen shows with direct exchange answers; local error log | a deliberately wrong price makes it fail |
| 2 | 1 | Reference = Deribit index, labelled with type and age; each expiry's own forward for its gamma; zero gamma found by moving the index and all forwards together; Python and TypeScript alike | all options pages agree within 0.05 %; stale data flagged |
| 3 | 2 | Feed health registry; indicator in every view with seconds since last message, gaps, clock offset; trade list judges the trade stream, not the book | network off → warning within seconds; on → backfilled and cleared |
| 4 | 3 | Gap points and hatching; cumulative delta only over an unbroken run, else marked partial; progress bar and cancel | no line or total spans an unmarked gap; candle volume matches the exchange within a stated tolerance |
| 5 | 11 | Retry button and data date; BIS figures also shipped as a dated file from a script | both pages show values while BIS is down |
| 6 | 12 | `DATA-RIGHTS.md` from the providers' own terms pages | every source has a link, rights and attribution |
