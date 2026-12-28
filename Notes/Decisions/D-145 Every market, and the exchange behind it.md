---
id: D-145
date: 2026-12-25
status: active
tags: [decision, markets, terminal, data, academy]
---

# D-145: Every market, and the exchange behind it

Index: [[DECISIONS]] · Plain English: [[PE-76 Stocks, gold and oil around the clock]] · Phase: [[Phase 59 - Every Market]] · Legal: [[LG-47 Contracts on stocks and other markets - legal check|LG-47]] · Replaces the limit to coins in: [[D-093 Crypto only, markets from Binance's list|D-093]] · Goes with: [[D-146 Splits and payments count everywhere|D-146]]

> **In plain words:** the app now also has the 260 contracts on stocks, funds, metals, energy and currencies, in every tool. It knows when their real exchange is closed, converts share splits, and counts dividends and funding in every test. Six long lessons explain it.

**Reason:** the owner asked for far more information that can lead to a trading edge. A survey of free sources showed that Binance lists about 260 perpetual contracts on things that are not coins, with the same free data. The app had left them out.

| Choice | Why |
|---|---|
| All USD-M perpetuals of Binance, sorted into three classes: coins; stocks and funds; metals, energy, currencies | One search, one watchlist, one Builder for everything |
| 15 own sectors for stocks and funds, names from a table in the program (`assets.ts`) | Binance gives only a short name. "micron" or "chips" must find something |
| The hours of the exchange behind a contract come from a file (`config/home_hours.toml`), compared with Binance's own schedule | The most important difference to a coin: at night nothing outside checks the price |
| Closed hours are shaded on charts, and there are measures for them in the Builder (group "Home exchange") | What can be seen should also be testable |
| New pages `PERF`, `NITE` and `GAPS`; everything else is an extension of existing pages | Nothing is shown twice |
| Strength is measured in usual moves of each market, with an own simple formula. The picture of it is called "Who is gaining" | 5 % is little for a small coin and much for gold. The known name for such pictures is a trademark |
| Stock contracts never enter the ranking test of coins | That test asks a question about coins, with coins that disappeared |
| Fee stays at 0.05 % per side and the app says that this rate is not confirmed for these contracts | Binance's table of fees cannot be read by a program |
| Lessons in a long format: how it works, numbers, a tour, what fools you, evidence, from an idea to a rule, exercises | Owner request |

**Left out:** company figures (sales, profit). The US authority SEC gives them away, but asks programs for a contact address and refuses browsers. The owner has to decide ([[Needs Owner]]).
