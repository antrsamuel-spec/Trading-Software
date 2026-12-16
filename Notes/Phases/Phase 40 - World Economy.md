---
tags: [phase]
phase: 40
---

# Phase 40 - World Economy

Up: [[Index]] · Decision: [[D-126 World economy from official sources|D-126]] · Session: [[2026-12-16 S43 World economy]] · Plain English: [[PE-57 The world economy on one screen]]

> **In plain words:** key rates, inflation, US figures, yield curves and currencies in the terminal, and results in the calendar.

Branch `phase-40-world-economy`, built on `main`.

## What changed
- **ECON, COUN, ECST, GC, FX** in the new group "Economy". A country or currency may come first: `JAPAN COUN`, `EUR JPY FX`.
- **Calendar:** results of US inflation, jobs and producer prices and of four central banks' decisions; `ECO RESULTS` for 45 days, News tab for 14. New dates: ECB, Bank of England, Bank of Japan for 2027. All official dates read again on 2026-12-16.
- **Server:** `/feeds/treasury/<year>.csv`; the same as a rewrite in `frontend/vercel.json`.
- **Academy:** new lesson "The world economy on one screen"; the calendar and functions lessons updated.
- **Legal:** four new recipients in the notice, privacy policy (2.10), data sources, storage page and security policy. Terms 2.3, so the notice appears once more ([[LG-43 Economic data - legal check|LG-43]]).

## Verification
- **Unit tests:** 808 Python and 237 frontend tests passed
- **Pyodide:** 807 passed, 1 skipped
- **Full `ui_check.mjs`:** 385 of 385 passed on the final version. In that run the US figures (ECST) were not loaded, because earlier runs had used up the bureau's 25 questions of the day; it checked that the app says so. The US figures passed in the first full run (385 passed, 1 failed: a notice from Chrome about a closed connection). The second run failed on the used-up limit and the same kind of notice. The check now ignores Chrome's 'Ping received after close'.
- **Second source (St. Louis Fed):** the Fed's range (4.00-4.25 %), the ECB's rate (2.50 %), 2- and 10-year yields of 14 December (4.72 %, 4.86 %), inflation (3.7 %), jobs and unemployment agree. It has no yearly inflation for October 2026 either.
- **Looked at:** screenshots in the dark and the light theme, enlarged and in a small panel. This found a wrong "before", a cut-off history and two pages disagreeing; all fixed.

## Limits
- **The US yields on the website are not tested.** The rewrite works only once the site is deployed on Vercel. Locally the same file comes through `run.py` and works.
- The BIS gets new key rates some days after a decision, and US inflation there is about two months behind ECST.
- The Bank of Japan names no time; the countdown ends at 12:00 in Tokyo.
- US figures cover three years (the bureau's limit for browsers).
- Tested with Chrome on Windows only.
