# Phase 5: usability and trimming

> **In plain words:** the last phase is built: the app works on a phone, is easier to read and use with a keyboard, and its news, charts and empty screens are tidier.

Approved by the owner on 30 December 2026 ("finish phase 5 and push"). The plan from 29 December is replaced by what was built.

## What each item got

| Item | What it asks | What was done |
|---|---|---|
| 31 Phone layout | Small header, one window at a time with swipe, 44 px touch targets | Header in two rows, one window with a switcher (‹ 2 of 3 ›) and swipe, finger-sized controls. No separate drawer: the drawing bar is opened with `DRAW` |
| 32 Speed | Under 33 MB on a first visit, no minute-long waits | Measured on the live site on 30 December: 28.3 MB in all; the sign-in screen after 1.2 s; everything loaded after 12.6 s on the measuring computer's connection. Nothing changed for it |
| 33 Time zone | The computer's zone by default, searchable | Built (D-191) |
| 34 Readability | WCAG AA contrast, nothing under 12 px | Every size raised to 12 px or more, theme colours adjusted, both held by a test for every theme |
| 35 Names | Plain names first, search by name or code, favourites | A star on every page in the function bar's list (D-192) |
| 36 Empty screens | An explanation and one next action | Price alarms and Journal got buttons. Screener and correlations already start with useful content |
| 37 One identity | One name and wording | Checked: no other app names left |
| 38 Start where you left off | Open on the last desktop | Replaced by the owner's later description: the start page comes first, and Terminal opens the Main desktop |
| 39 News relevance | Chosen market first, filters, muted words, no duplicates | Chosen market and big news first, "Major only", order choice, muted words. Repeated stories were already folded together |
| 40 Chart polish | Symbol favourites, list of drawings, compare overlay | Star in the market search, a list of drawings (hide, lock, delete), "Compare with" in a chart's settings |
| 41 Accessibility | Keyboard, focus, labels, never colour alone | Shift and the arrows resize a window; bought and sold also differ by arrow, shape or dashes. Labels checked on the main screens. Not tried with a real screen reader |
| 43 Function list | Main pages first, the rest under Advanced | Built (D-192) |
| 44 Duplicates | One way into each thing | `TOP` still works but is no longer listed twice; the other doubles went with the single desktop |
| 47 Rarely used pages | Country, currency and oil pages under Advanced | Built (D-192) |

## Still open to the owner

- The 15 main pages (`terminal/shelves.ts`) are the proposal; say which to swap.
