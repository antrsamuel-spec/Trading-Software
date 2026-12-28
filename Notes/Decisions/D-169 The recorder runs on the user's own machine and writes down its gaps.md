---
id: D-169
date: 2026-12-28
status: active
tags: [decision, data, recorder]
---

# D-169: The recorder runs on the user's own machine and writes down its gaps

Index: [[DECISIONS]] · OBRIUM item 6 · `docs/RECORDER.md`

> **In plain words:** a small program now records market data while the app is closed, and lists every stretch it missed.

## Decided
- One Python program; the only extra library is `websockets`, already used by the project.
- One SQLite file a day, one compressed block per stream and minute; 14 days, at most 5 GB.
- Gaps: time not running, lost connection, and missing trade numbers.
- Reading needs a token of 24 characters or more; it listens on this computer only.
- Public data only; a test fails if any order address or trading key appears in the code.

## Checked
9 tests; a live run of 70 seconds with no gaps; refused without the token; after a stop and restart the missing seconds were listed; the Windows start script restarted it after it was stopped.

## Not done
The 72-hour run, Docker (not installed here), the app reading the history (item 4).
