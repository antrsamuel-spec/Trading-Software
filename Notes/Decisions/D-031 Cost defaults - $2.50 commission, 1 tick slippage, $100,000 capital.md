---
id: D-031
date: 2026-11-10
status: superseded
tags: [decision]
---

# D-031: Cost defaults - $2.50 commission, 1 tick slippage, $100,000 capital

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Every pretend trade pays a fee ($2.50 each way, a guess until you give your broker's real number) and a small price penalty, so results include realistic costs.

**Decision:** `config/execution.toml`: commission $2.50 per contract per side (PLACEHOLDER), 1 tick slippage on market and stop fills, $100,000 starting capital. All can be changed per run in the Backtest tab.

**Why:** Typical retail all-in ES commission is roughly $2 to $3 per side. The owner hasn't supplied their broker's figure yet, so every result carries a placeholder warning.

**Notes:** Starting capital only affects percentages (drawdown %, Sharpe), not dollar P&L.

**Superseded (commission only):** [[D-055 Commission estimate raised to $3.50 per side|D-055]], 2026-11-10. Slippage and capital unchanged.
