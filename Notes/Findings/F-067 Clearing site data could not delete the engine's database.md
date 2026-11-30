---
id: F-067
found: 2026-11-30
area: privacy
tags: [finding]
---

# F-067: Clearing site data could not delete the engine's database

Index: [[Findings]] · Decision: [[D-094 Direct connections, consent first, new legal model|D-094]] · Legal: [[LG-14 Browser storage, cookies and consent|LG-14]]

> **In plain words:** the "Clear all data stored by this site" button said everything was gone, but the engine was still using its database, so the browser refused to delete it. Now the button stops the engine first, and only says "cleared" when the data really is gone.

**What:** `clearSiteStorage` asked IndexedDB to delete the engine's database `/data` while the engine's worker still had it open. The browser reports such a request as "blocked"; the code treated "blocked" as done and showed "Cleared". The worker could also have written its in-memory files back afterwards. The storage page and the privacy policy promise that the button deletes everything.

**Fix / consequence:** `stopEngine()` (`frontend/src/engine/client.ts`) terminates the worker first; the delete then waits for real success (up to 10 s). If it still fails, the page says so and points to the browser's own "Clear site data". The engine banner shows "Site data cleared. Reload the page to start again."

**Evidence:** `ui_check.mjs` checks that `/data` is gone after clearing ([[2026-11-30 S17 Verification]]).
