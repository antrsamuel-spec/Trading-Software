---
id: F-101
found: 2026-12-25
area: data
tags: [finding]
---

# F-101: The weights of US inflation follow from its index numbers

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Lesson: [[AC E2.2 What inflation is made of]]

> **In plain words:** how much food, energy or rent counts in US inflation can be calculated from the published numbers.

**What:** the labour bureau's table of weights may not be read by programs. But from one December to the next, the total is an exact weighted sum of its parts. Twelve months of index numbers therefore give the weights back.

- Compared with the bureau's own rounding, a group is right to about 0.05 percentage points.
- `scripts/us_prices.py` refuses a split that leaves an error larger than rounding, because then a part is missing.
- It does not work well enough for new cars and transport services. The page shows no weight for them.

**Consequence:** ECST shows what each part adds to inflation, and says that the weights are calculated here.

**Evidence:** output of `scripts/us_prices.py`; tests in `economy.test.ts`.
