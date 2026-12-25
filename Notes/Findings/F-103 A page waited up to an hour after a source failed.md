---
id: F-103
found: 2026-12-25
area: data
tags: [finding]
---

# F-103: A page waited up to an hour after a source failed

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]]

> **In plain words:** when a statistics office did not answer once, its page stayed empty for up to an hour. Now it asks again after a minute.

**What:** a page that loads figures asked again only at its usual time: after an hour for most official figures, never for the page of one country. The option trades of the past day (FLOW, RGM, GEX) and the satellite pictures were asked for only once.

**Found by:** the server of the BIS (key rates, inflation, strength of currencies for ECON and COUN) was down on 25 December 2026. It answered every question with "Application is not available". The pages said so, but ECON also kept saying "Loading…". Reading the new code again showed the same gap for trades and pictures.

**Fix:** after a failure the next try comes after 1, 3, 9 and 27 minutes, then at the usual time (`nextTry.ts`, used by `useLoad` for every page of the terminal, by the globe and by the map). Option trades are asked for again after 15 seconds, then ever more rarely, and go on from what is already loaded. The US labour bureau, with its limit of 25 questions a day, is not asked more often: its failures are handled before this step.

**Checked and not used:** DBnomics has a copy of the BIS figures, but it stopped in July 2025.

**Evidence:** `terminal.test.ts`, `optionFlow.test.ts`, `world.test.ts`; in the browser with a source that failed first and answered later: after one minute the figures were there and the message was gone.
