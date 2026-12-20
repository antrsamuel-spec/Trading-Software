---
id: D-133
date: 2026-12-20
status: active
tags: [decision, academy]
---

# D-133: Documented edges before indicators

Index: [[DECISIONS]] · Plain English: [[PE-64 Edges that are written down]] · Phase: [[Phase 47 - Documented Edges]] · Finding: [[F-090 Trend, momentum and carry on Binance perpetuals|F-090]] · Builds on [[D-120 Quant 7 research craft and microstructure|D-120]] · Previous: [[D-132 A quieter, professional design|D-132]]

> **In plain words:** nine new lessons: three well-known ways markets have paid people, how to test and hedge them properly, and what exchanges and taxes can cost you.

**Reason:** owner request with a list of topics.

| Choice | Why |
|---|---|
| New part **Quant 8, Documented edges** (7 lessons); exchange risk and taxes in **Phase 7**, before real money | The first seven build on the quant tools; the other two concern everyone who goes live |
| Items that are app tools (ranking backtest, spot + perp backtest, margin simulator, rule lock, trial counter, own history) are taught as Python exercises for now | The request was for lessons. The lessons say plainly what the app does and does not do. The tools are proposed as separate phases |
| Own measurement on Binance perpetuals, next to the papers | The owner asked how fast each edge has decayed. Papers end years ago |
| One setting per edge, fixed and hashed before the first result (`scripts/edge_study.py`, rules hash `a5cd74e9e8637511`) | The module teaches locked rules, so it must follow them |
| Delisted coins included, list of coins chosen week by week | Otherwise survivorship bias |
| Results shown as they came out, with the bar for three tries (t = 2.39) | No claim of profitability (CLAUDE.md rule 9) |
| Tax lesson: Germany as the example, dated, "not tax advice", ask a Steuerberater | Owner request; tax rules change, and a reform is being discussed |
| Files and numbers of "From practice to real money" and "Your final project" moved to 7.10 and 7.11 | They stay last. Lesson ids are unchanged, so progress and links stay |
