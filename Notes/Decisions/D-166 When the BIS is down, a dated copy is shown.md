---
id: D-166
date: 2026-12-28
status: active
tags: [decision, data, ui]
---

# D-166: When the BIS is down, a dated copy is shown

Index: [[DECISIONS]] · OBRIUM item 11

> **In plain words:** the pages about countries' interest rates and inflation were empty because the organisation that publishes the numbers was offline. They now show a saved copy, say which day it is from, and offer a button to try again.

## What was wrong
- ECON and COUN showed only dashes and "The BIS could not be reached". The BIS live interface answered 503 (an outage, not a blocked request).
- There was no way to try again without reloading.

## Now
- `scripts/bis_snapshot.py` builds `frontend/src/economy/bis_stored.json` from the BIS bulk files (first copy: files of 22 December 2026, about 1.4 MB, loaded only when needed).
- The live answer is always asked first. If it fails, the copy answers, with a line naming its day and **Try again**. A live answer replaces it.
- Nothing is estimated. Daily key rates are stored as days of change and rebuilt; a hole stays a hole.
- Older exchange-rate strength is one real value per month; the last 14 months are daily.
- ECST, GC, WIRP, FX and ENRG got the same **Try again** button. Their sources answered on 28 December.
- A request that gets no answer now ends after 30 seconds.

## Terms
BIS, [terms of permitted use](https://data.bis.org/help/legal): "The use of the statistics is unrestricted, provided that" the BIS is named as source, nobody pays extra, and no endorsement is implied. The general [terms](https://www.bis.org/terms_conditions.htm) allow redistributing BIS material for non-commercial purposes. The page "About BIS statistics" could not be read (403).

## Rejected
- DBnomics mirror of the BIS: newest value July 2025.
- A server function fetching the BIS: it would be down when the BIS is down.

## What the user must know
The copy ages. Run `python scripts/bis_snapshot.py` now and then and commit the file.
