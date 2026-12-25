---
id: F-103
found: 2026-12-25
area: data
tags: [finding]
---

# F-103: A page waited up to an hour after a source failed

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]]

> **In plain words:** when a statistics office did not answer once, its page stayed empty for up to an hour. Now it asks again after a minute.

**What:** a page that loads figures asked again only at its usual time: after an hour for most official figures, never for the page of one country.

**Found by:** the server of the BIS (key rates, inflation, strength of currencies for ECON and COUN) was down on 25 December 2026. It answered every question with "Application is not available". The pages said so, but ECON also kept saying "Loading…".

**Fix:** after a failure the next try comes after 1, 3, 9 and 27 minutes, then at the usual time (`useLoad` and `nextTry` in `terminal/parts.tsx`, for every page of the terminal). The US labour bureau, with its limit of 25 questions a day, is not asked more often: its failures are handled before this step.

**Checked and not used:** DBnomics has a copy of the BIS figures, but it stopped in July 2025.

**Evidence:** `terminal.test.ts`; in the browser with a source that failed first and answered later: after one minute the figures were there and the message was gone.
