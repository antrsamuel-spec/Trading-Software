---
tags: [plain-english]
---

# Why optimizing can fool you

Up: [[Plain English Index]] · Previous: [[PE-09 Reading the results]] · Next: [[PE-11 The screen you see]]

## The temptation

Every strategy has settings: how many bars to average, how far away to put the stop. It's tempting to try dozens of combinations and keep whichever did best. That's called **optimizing**.

## The trap

Try enough combinations and one will look great **by luck alone**, like flipping 50 coins and declaring the one that landed heads five times in a row "skilled". This is called **overfitting**: the settings fit the past's random wiggles, not anything that repeats.

## The defence: test on data the choice never saw

The Optimize tab always splits history in two:

- **In-sample:** the part used to pick the settings.
- **Out-of-sample:** a later part the choice never saw, which acts as the honest exam.

Both are shown **side by side**, with a red warning above them.

**Walk-forward** repeats this several times: choose on one stretch of history, test on the next, step forward, and repeat.

## A real example from testing

In the test run on 10 November 2026, the four combinations of the crossover strategy all **lost** money in-sample, then all **made** money out-of-sample. The ranking from the first half told you nothing about the second. That's not a reason to trust the second half either: it was a few weeks of data. It's a reminder of how noisy these numbers are.
