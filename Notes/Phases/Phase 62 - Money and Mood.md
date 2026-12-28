---
tags: [phase]
phase: 62
---

# Phase 62 - Money and Mood

Up: [[Index]] · Decisions: [[D-153 Dollar liquidity counts late|D-153]], [[D-154 Fear and greed with its source beside it|D-154]], [[D-155 Attention is read from Wikipedia two days late|D-155]] · Session: [[2026-12-28 S65 Money and mood]] · Plain English: [[PE-79 Money, mood and attention]] · Builds on: [[Phase 61 - Outside Numbers]]

> **In plain words:** you can now see how much money the US system has, how frightened or greedy the crypto market is said to be, and whether people are reading about a market. All three can be used in rules and tests. In our own tests none of them predicted prices by itself.

Branch `phase-62-money-and-mood`, on top of phase 61. Fourth part of the programme of five phases (59 to 63).

## What was added

| Where | What |
|---|---|
| Builder, laboratory, backtest | Six measures: change of dollar liquidity, change of the Treasury's cash, reverse repo, fear and greed, its change, Wikipedia attention |
| Terminal `LIQ` | The sum and its three parts since 2023, with test buttons |
| Terminal `MOOD` | Fear and greed, and views of the article about the market on the screen |
| Academy | [[AC E1.12 Dollar liquidity\|E1.12]] and [[AC E1.13 Fear, greed and attention\|E1.13]], three drawings, two practice tasks, two Python exercises |
| Legal texts | Privacy policy 2.22 and data sources: Treasury Fiscal Data, alternative.me, Wikimedia, more from the New York Fed |

## Where the code is
- `src/tradinglab/altdata/money.py`, `service.py`; `builder/indicators.py`; `api/backtest_routes.py`, `research_routes.py`.
- `frontend/src/terminal/LiqScreen.tsx`, `MoodScreen.tsx`.
- `scripts/money_study.py`: repeat the study.

## Verification
- 1,082 Python tests, 1,080 in the browser's Python (2 skipped), 525 interface tests: all passed
- **Full `ui_check.mjs`:** 693 checks passed and 2 failed. Both failures were the IMF's PortWatch refusing requests (its quota per minute, shared by all its users): the straits' signs and table were missing, and the app said why. ECON and COUN were not checked because the BIS statistics were out of service. The check now expects the app's message when PortWatch refuses and skips what needs its figures; that part was run again and passed. The full check was not repeated after that change
- The browser checks compare the liquidity sum with the newest figures of the New York Fed and the Treasury, the index with alternative.me and the attention with Wikimedia's daily counts

## Limits
- From 2023 only.
- Publication times of the Treasury and the New York Fed are not stated on their pages; the app waits longer than usual.
- The index of alternative.me can be recalculated by its publisher.
- Attention exists only for the 23 markets with an article.
- Findings: [[F-120 What our tests of money, mood and attention say|F-120]].
