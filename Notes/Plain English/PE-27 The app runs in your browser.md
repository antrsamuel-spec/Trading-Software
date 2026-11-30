---
tags: [plain-english]
---

# The app runs in your browser

Up: [[Plain English Index]] · Previous: [[PE-26 The legal side]] · Technical: [[D-092 The engine runs in the visitor's browser|D-092]], [[D-093 Crypto only, markets from Binance's list|D-093]], [[D-094 Direct connections, consent first, new legal model|D-094]], [[D-095 Ticker search instead of a drop-down|D-095]]

> **In plain words:** before, the website was only a window onto your PC, so your PC had to be running. Now the whole program travels to each visitor's browser and runs there.

## What changed

- **No PC needed.** The calculating part of the app (written in Python) now runs inside the browser, thanks to a tool called Pyodide that lets browsers run Python. Vercel only hands out the files.
- **Crypto only, but all of it.** Instead of Bitcoin and Ether only, you can pick any of about 520 coins Binance trades as perpetual futures. Stock-index futures such as ES are not in this version, because their free data sources do not allow it.
- **Type to find a coin.** Type "sol", "pepe", "doge" or a theme like "ai" or "meme" and the box suggests matching coins and related ones. Arrow keys and Enter work too.
- **Everything else works as before:** charts, footprints, gamma levels (Bitcoin and Ether), backtests, the optimizer, robustness tests, portfolios, the builder, the signal lab, the Academy.

## What visitors notice

- The first visit downloads about 33 MB once (like a small app), then starts in seconds.
- A notice asks before anything is loaded from Binance or Deribit, because their servers then see the visitor's internet address.
- Saved strategies and portfolios stay in that visitor's own browser.

## Why it is also simpler legally

You no longer pass anyone's data or requests through your PC. Each visitor fetches the market data for their own use, which is what the data licences allow ([[LG-37 The browser engine - legal consequences]]).
