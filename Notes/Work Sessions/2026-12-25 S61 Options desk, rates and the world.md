---
tags: [session]
date: 2026-12-25
---

# 2026-12-25 S61 Options desk, rates and the world

Up: [[Index]] · Phase: [[Phase 58 - Options Desk and World]] · Decision: [[D-144 Options desk, rates and the world|D-144]] · Previous: [[2026-12-21 S60 Volume profile and absorption numbers]] · Plain English: [[PE-S61 Session 61 story]]

> **In plain words:** eleven new pages in the terminal: what open options do to the price, where interest rates may go, how much oil is in storage, and what the earth looks like today, with ships, storms and straits. Each page has a lesson.

- The owner sent a video of another product and asked for all of its features in this app's own style, with models in 2D or 3D, lessons and documentation, while asleep.
- The video was looked at picture by picture; the list of features became the list of work. For each, a free and open source was looked for first.
- Built in this order: calculations, 3D surface, option pages, indicators, rates, currencies and energy, news, world and ships, files and desks, lessons, legal texts.
- Findings: [[F-094 The quarter of the day explains little|F-094]] to [[F-109 Small errors that only showed at full size|F-109]].
- At the end the new code was read twice more from the start. That found six faults, all corrected: sources that were not asked again ([[F-103 A page waited up to an hour after a source failed|F-103]]), option trades that could be missing after a break and a starting price that could be hours old ([[F-106 Option trades of a break could be missing|F-106]]), a satellite picture that would have kept yesterday's look under today's date on a page left open, tiny negative numbers saved as text in the files of DATA, and a change of volatility "in a day" that covered 26 hours.
- Then it was measured for how long every page stands still. The options desk and the what-if map did so again and again; that is gone ([[F-104 Pages with options stood still for moments|F-104]]).
- The browser check compares the page with the Python engine. One of its last runs found a flaw that both had in common: zero gamma was not always the nearest one ([[F-107 Zero gamma was not always the nearest one|F-107]]).
- The expiry of 25 December 2026 at 08:00 UTC was watched live with eight option pages open. They changed to the next expiry within five seconds and without an error; the past hours of one page did not stay as they were ([[F-108 The gamma field forgot what had ended|F-108]]).
- Every new page was looked at once more at full size, which showed small errors ([[F-109 Small errors that only showed at full size|F-109]]).
- The browser check itself was corrected twice. It took a grid line for the shading of a night, because both have nearly the same colour, and it took a minute in which the price fell by 80 dollars for a mistake in the recorded order book.
- The new lessons were proofread as well. One statement was out of date: Deribit is no longer the only large market for Bitcoin options ([[F-105 Deribit has only about half of the Bitcoin options|F-105]]).
- Browser check: 619 passed, 0 failed (25 December 2026, commit `736907e`). The pages `ECON` and `COUN` could not be checked, because the statistics of the BIS were out of service that day; both say so.
