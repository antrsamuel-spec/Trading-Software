---
id: D-155
date: 2026-12-28
status: active
tags: [decision, data, legal]
---

# D-155: Attention is read from Wikipedia two days late

Index: [[DECISIONS]] · Plain English: [[PE-79 Money, mood and attention]] · Phase: [[Phase 62 - Money and Mood]] · Legal: [[LT 08 Data sources]]

> **In plain words:** how often people opened the Wikipedia article about a market shows whether it is being talked about. The app counts a day only two days later.

**Source:** Wikimedia's page view figures (CC0), English Wikipedia, people only (no robots). 23 markets: ten coins, eleven shares, gold and silver.

| Choice | Why |
|---|---|
| A fixed list of articles | A wrong article would give a number that looks fine and means nothing |
| Two titles where an article was renamed (XRP, Chainlink) | Otherwise the history breaks in the middle |
| 7 days against the last 90 | Single days jump with the day of the week and the news |
| No contact address is sent | Wikimedia asks automated clients for one; the app runs in the visitor's browser, which identifies itself |
| "Too many requests" is shown as such | Seen while building: about a dozen quick requests were enough |
