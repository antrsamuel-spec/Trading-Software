---
id: F-108
found: 2026-12-25
area: options
tags: [finding]
---

# F-108: The gamma field forgot what had ended

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Decision: [[D-053 Gamma model and its assumptions|D-053]] · Lesson: [[AC E1.3 The gamma field, and the replay of a day]]

> **In plain words:** options end every morning. The picture of the past day was drawn with the options that are open now, so what had just ended was missing from yesterday as well. Now the past keeps what was open then, as far as the app knows it.

**What:** the expiry of 25 December 2026, 08:00 UTC, was watched with eight option pages open. All of them changed to the next expiry within five seconds and without an error. But the gamma field (GXF) changed the past too: the strike 50,000, which had driven the price the day before (red), was suddenly green in those hours as well.

**Cause:** hours without a record were drawn with the options open now. After an expiry, those lack what has just ended, and options near their end are often the strongest of all.

**Fix:** `openNear()` in `options/record.ts`. An hour without a record takes the next known options, or the last known ones before it if options ended in between. What ended without ever being written down is still missing; the page and the lesson say so.

**Evidence:** a test in `optionFlow.test.ts`; looked at live after the expiry: the red strip runs up to 08:00 UTC and ends there.
