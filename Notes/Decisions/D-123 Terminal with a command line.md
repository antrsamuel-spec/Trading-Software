---
id: D-123
date: 2026-12-15
status: active
tags: [decision, terminal, chart]
---

# D-123: Terminal with a command line

Index: [[DECISIONS]] · Plain English: [[PE-54 The terminal]] · Phase: [[Phase 37 - Terminal and Command Line]] · Previous: [[D-122 Clickable drawings and a tool catalogue|D-122]] · Builds on: [[D-099 Live candles and the live screen|D-099]]

> **In plain words:** type a coin and a short code, press Enter, and the screen you want opens. Up to four screens sit side by side, and live candles now glide instead of jumping.

**Owner request (2026-12-15):** "turn this application into a bloomberg terminal ... while keeping all the preexisting features and the academy", then: "I want all functionality to work exactly like bloombergs functionality ... look for the best and most live ticker data that you can get and make the live charts move more flawlessly and more smoothely ... still keeping the styling of what we currently have".

**Decisions:**
- **Way of working, not looks:** a command line, short function codes, linked panels, numbered menus and a page history, as on professional terminals. The name, logo and look of other companies are not used ([[F-062 The app's branding resembled Binance's|F-062]]); the app keeps its own style.
- **Command grammar:** market and function in either order, then what the function needs (`ETH GP 1H`). A word that is both a coin and a function means the function when alone and the coin in front of a function (`W GP`).
- **Command line on every tab**, under the top bar. Research codes (BTST, OPT ...) open the existing tabs. The app still starts on the Chart tab.
- **Panels of one colour share their market.** Each panel keeps its own history; one step back undoes one command.
- **Existing charts are reused** in the panels, so a fix in the Chart tab also reaches the terminal. Drawing stays in the Chart tab.
- **Prices with every trade:** the aggregated-trade stream is the fastest trade feed Binance's futures market offers to a browser; the plain trade stream sends nothing. A late message never moves a price back.
- **Gliding candles:** the drawn candle closes the distance to the real price a little on every screen frame (time constant 70 ms). The readout always shows the exact price. Systems set to reduced motion get no glide.
- **Crypto perpetuals only.** The owner does not want stocks or classic futures unless every part of the order flow is available, and it is not for free.
- **Storage:** one new key, `terminal.v1`, in this browser only. Privacy version 2.7. No new hosts.

**Planned next (one phase each, after the owner's go):** market monitor, coin pages, world economy, options and risk, screener with news search, notes and export.
