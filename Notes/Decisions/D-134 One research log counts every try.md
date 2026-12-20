---
id: D-134
date: 2026-12-20
status: active
tags: [decision]
---

# D-134: One research log counts every try

Index: [[DECISIONS]] · Plain English: [[PE-65 Counting every try]] · Phase: [[Phase 48 - Rule Lock and Trial Counter]] · Previous: [[D-133 Documented edges before indicators|D-133]]

> **In plain words:** the app now remembers every rule you try and raises the bar for a result with each one.

**Reason:** the owner asked for the four tools proposed in [[Phase 47 - Documented Edges]].

| Choice | Why |
|---|---|
| One log for Research, Backtest, Optimize, Robustness and Portfolio | Tries in one tab also make luck more likely in the others |
| A new try is a different market, bar size, strategy, setting or risk rule. Another history length, fee or capital is not | Only changes that search for a better result should count |
| Required t = the 5 % level divided by the number of tries (Bonferroni) | Strict, simple and easy to explain. It is too strict when tries resemble each other; the lesson says so |
| Each row carries a hash of the row before | Removing or changing a row is noticed. This is an honesty aid, not security: whoever changes the whole log can hide it |
| "New question" starts a new count and stays visible | Sometimes a new idea is really new. The restart can be seen |
| Stored only in this browser | No server is needed, nothing is sent |
