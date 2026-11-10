---
tags: [plain-english]
---

# How we check things work

Up: [[Plain English Index]] · Previous: [[PE-11 The screen you see]] · Next: [[PE-13 Where everything is saved]]

Nothing is called "working" unless it has been tried. Four layers of checking are used.

## 1. Automatic tests

Small programs that check one thing each, such as "a limit order at 99 must not fill when the low is exactly 99". There are **237 Python tests** and **11 web-page tests**; `python run.py test` runs them all in a few seconds. Many compare results with sums worked out by hand.

## 2. Breaking things on purpose

A test that can never fail is useless. So the code is deliberately broken in specific ways (charge commission on only one side, let strategies see the future, and so on) and the tests must notice. In Phase 2, 16 deliberate breaks were tried. Two first went unnoticed, which revealed missing tests; those were added, and now all 16 are caught.

## 3. A robot using the real page

A script opens the real web page in a hidden Edge browser and clicks through it like a person: switching charts, running both strategies, downloading the CSV, using Optimize. It also reads the actual screen pixels to confirm the shading is drawn. **33 checks**, all passing.

## 4. Comparing with real data

Live checks download prices from Yahoo and compare them bar by bar with what the program shows.

## Checks can be wrong too

One browser check from the first session would have passed even if zoom were broken ([[F-019 A Phase 1 browser check passed for the wrong reason|F-019]]). It was rewritten so it can actually fail.
