---
id: D-201
date: 2027-01-02
status: active
tags: [decision, data]
---

# D-201: a new year without its yield file

Index: [[DECISIONS]]

> **In plain words:** in the first days of January the US government has not yet published the new year's interest rates, so the app now reaches one year further back and still has something to compare with.

## Decided
- When this year's file is missing, the app also loads one more past year (`economy/sources.ts`).
- The local server answers "no such year" (not an error) for the new year until 10 January.
- The browser check asks for at least one of the three central banks in the calendar's list: which of them fall within its 30 days depends on the date.

## Why
Found by the full browser check on 2 January 2027: the yield and rate screens had lost their comparisons, and the local app showed an error.
