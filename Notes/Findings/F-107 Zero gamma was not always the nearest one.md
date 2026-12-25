---
id: F-107
found: 2026-12-25
area: options
tags: [finding]
---

# F-107: Zero gamma was not always the nearest one

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Assumptions: [[D-053 Gamma model and its assumptions|D-053]] · Lesson: [[AC E1.1 Gamma, strike by strike]]

> **In plain words:** zero gamma is the price at which hedging would change from calming to driving. Shortly before a large expiry there are two such prices, and the app sometimes showed the one that was a little farther away. Now it shows the nearer one and names the other.

**What:** on 25 December 2026, 53 minutes before an expiry with 59 % of all gamma, nearly all of it at one strike (50,000), the sum changed its sign on both sides of the price: at 49,561 and at 50,362. The page showed one of them, the Python engine the other.

**Cause:** both programs looked for the change of sign on a grid with a step every 0.25 % and measured the distance from the point of the grid before it, not from the crossing itself. That made the upper one look nearer than it was, and the lower one farther. A difference of a few dollars between the two prices was enough for a different answer. The rule was as old as the gamma levels of the chart (Phase 4).

- The gamma field (GXF) looked only every 1 % at first. It could overlook a band around a strike that was narrower than that.

**Fix:**
- `zero_gamma_level()` in `options/gamma.py` and `flipOf()` in `options/exposure.ts` calculate every crossing and take the nearest one.
- `flipNear()` in `options/field.ts` uses the same steps as the other pages, near the price first.
- GEX names the second price if it is within 2 %.

**Evidence:** tests in `test_gamma.py`, `exposure.test.ts` and `field.test.ts` with such a band. The old rule gave the farther one for 3 of 17 prices, the new one for none.

**Found by:** the browser check that compares the page with the Python engine.
