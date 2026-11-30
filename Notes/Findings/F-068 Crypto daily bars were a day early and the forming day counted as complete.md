---
id: F-068
found: 2026-11-30
area: data
tags: [finding]
---

# F-068: Crypto daily bars were a day early and the forming day counted as complete

Index: [[Findings]] · Decision: [[D-093 Crypto only, markets from Binance's list|D-093]] · Related: [[D-085 Longer timeframes built from shorter bars|D-085]]

> **In plain words:** on the 1D chart for crypto, each day's candle carried the previous day's date, and today's unfinished candle was treated as finished. A backtest on daily crypto bars could therefore use a day that was not over yet. Fixed: a crypto day now runs from midnight to midnight UTC, and today's candle is always marked as still forming.

**What:** `sessions.session_open_utc` applied the CME rule "trading day D opens the evening before" to every market. Crypto's trading day is the UTC calendar day (`contracts.toml`), so its open was placed 24 hours early. Consequences: every crypto daily bar was stamped one day early; the current day's bar ended "yesterday" by that clock and passed `split_complete` as **complete** (against D-021: provisional data never in a backtest); the same day was then also built again as the forming bar, so `/api/bars` sent one time stamp twice and the chart library threw "Value is null". Found by the rewritten browser check (`ui_check.mjs`: no browser errors). It predates the browser engine; ES daily bars were never affected.

**Fix / consequence:** for always-open markets the day opens at its own midnight (`session_open_utc`). Daily crypto backtests no longer include the unfinished day, so their results can differ slightly from before. Tests: `test_crypto_daily_bar_is_the_utc_calendar_day`, `test_crypto_forming_day_is_provisional_never_complete` (both failed before the fix).

**Evidence:** [[2026-11-30 S17 Verification]].
