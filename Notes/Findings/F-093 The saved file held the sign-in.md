---
id: F-093
found: 2026-12-21
area: security
tags: [finding]
---

# F-093: The saved file held the sign-in

Index: [[Findings]] · Phase: [[Phase 56 - Volume Nodes and Absorption]] · Related: [[D-138 Accounts and a start page|D-138]]

> **In plain words:** the file made by "Save everything to a file" also held the key that keeps you signed in. It is left out now.

**What:** SAVE copies every storage entry of the app except a short list. When accounts were added (phase 52), `account.v1` with the sign-in tokens became one of those entries, and nobody added it to the list. The file is readable text.

**Found by:** looking at the screenshot of the SAVE page: its list named `account.v1`.

**Fix / consequence:** the sign-in is on the list (`terminal/backup.ts`), and an older file's sign-in is ignored when it is loaded. No email address with a password was in the file, only the tokens and the address. Files saved from phase 52 until now should be deleted; signing out in the browser where the file was made ends that sign-in at the service.

**Evidence:** a test in `screener.test.ts` and a check in `ui_check.mjs` on the real file.
