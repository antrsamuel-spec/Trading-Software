---
id: D-095
date: 2026-11-30
status: active
tags: [decision, interface]
---

# D-095: Ticker search instead of a drop-down

Index: [[DECISIONS]] · Decided 2026-11-30 · Plain English: [[PE-27 The app runs in your browser]]

> **In plain words:** instead of scrolling a list of 520 coins, you type a few letters (or a name like "pepe" or a theme like "ai") and the app suggests matching coins and related ones.

**Decision:**
- `TickerSearch` (`frontend/src/components/TickerSearch.tsx`) replaces the market drop-down in every tab, keeping the element id (`<prefix>symbol`, so tours and checks still work). It is an ARIA combobox: ↑ ↓ to move, Enter to pick, Esc to close; leaving the box with an exact ticker typed picks it.
- **Ranking** (`frontend/src/tickers.ts`, `suggest`): exact ticker, then ticker prefix, then name prefix, then contains; ties by popularity (order of the built-in `COIN_NAMES` list, about 150 well-known coins). `1000`-prefixed tickers (1000PEPE) match their coin name.
- **Related coins:** those sharing a Binance category with the best matches, listed under "Related · tags".
- **Browsing:** an empty box shows the most followed coins and category chips (categories with at least 3 coins, without Binance's internal ones); `cat:<name>` lists a category.
- Coins with options data are labelled "options". The footer counts all available perpetuals.
- `data-symbol` on the input holds the chosen ticker for scripts.

**Why:** owner request (2026-11-30): "instead of the combobox for selecting the ticker, ... the user types in a ticker ... and it shows possible cryptos the user would want to select or relating ones to what they typed."

**Evidence:** `frontend/src/tickers.test.ts` (6 tests); [[2026-11-30 S17 Verification]].
