---
id: D-153
date: 2026-12-28
status: active
tags: [decision, data, legal]
---

# D-153: Dollar liquidity counts late

Index: [[DECISIONS]] · Plain English: [[PE-79 Money, mood and attention]] · Phase: [[Phase 62 - Money and Mood]] · Legal: [[LT 08 Data sources]]

> **In plain words:** the app adds up three official figures about money in the US system and says how that changes. A test only uses a figure some days after the day it describes, when everybody could have seen it.

**Sources:** the Federal Reserve Bank of New York (securities held, reverse repo) and the US Treasury's Fiscal Data (cash account). Net liquidity = securities − cash account − reverse repo. It is this app's calculation and is labelled so.

| Choice | Why |
|---|---|
| Holdings and the cash account: usable from the third US business day after their date | The pages give no exact publication time. One extra day covers holidays ordered at short notice |
| Reverse repo: usable from the next day | The result is published the same day |
| From 2023 | The layout of the Treasury's statement changed before that |
| Changes over calendar days, not candles | A rule means the same on hourly and on daily candles |
| The New York Fed's required notice on the page and in the data sources | Condition of its terms of use |
