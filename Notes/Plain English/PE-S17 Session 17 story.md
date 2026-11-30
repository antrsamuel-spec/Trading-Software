---
tags: [plain-english, session]
---

# Session 17 story: the app moves into the browser

Up: [[Plain English Index]] · Technical: [[2026-11-30 S17 Browser engine]]

1. **You asked** whether the whole app could run in the browser with every feature kept, crypto only, with a type-to-search coin picker, and everything documented.
2. **Yes:** the Python engine now runs inside the browser (Pyodide). The same code and the same tests run there: 572 of them pass inside the browser's Python.
3. **More coins:** the list of markets comes from Binance itself, about 520 coins.
4. **New coin search:** type letters or a name and get matching and related coins ([[PE-27 The app runs in your browser]]).
5. **Legal texts updated:** visitors' browsers now fetch data themselves after a notice; the privacy policy, terms, storage and licence pages say so ([[LG-37 The browser engine - legal consequences]]).
6. **Five bugs found and fixed** along the way: daily crypto candles carried the previous day's date and today's unfinished candle counted as finished; a library guessing extra columns from folder names; tabs that started on a market that no longer exists; the chart briefly showing the previous coin's prices under the new coin's name; and the "clear all data" button not really deleting the engine's data.
7. **Your turn:** merge the pull request and check one Vercel setting ([[Needs Owner]]).
