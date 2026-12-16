---
id: D-128
date: 2026-12-16
status: active
tags: [decision, terminal]
---

# D-128: Screener, news search, notes and files

Index: [[DECISIONS]] · Plain English: [[PE-59 Find, note and keep]] · Phase: [[Phase 43 - Screener, Notes and Files]] · Legal: [[LG-45 Saving data to files - legal check|LG-45]] · Previous: [[D-127 Options and stress tests in the browser|D-127]]

> **In plain words:** you can ask for all markets that fit your conditions, search the news further back, write notes, and take everything with you as a file.

**New functions:** EQS (screener), NOTE, SAVE. **Extended instead of doubled (D-124):** N searches with phrases, OR, exclusions and older headlines; the CSV button of HP became the ⤓ in every panel's title bar.

| Choice | Why |
|---|---|
| Live conditions are tested first, candles loaded only for markets that still fit | Candles for all 563 markets would use about half of the exchange's allowance per minute |
| At most 4 requests at once, 110 ms apart; a pause of a minute when the exchange asks | Charts need requests too; a blocked address would stop the whole app |
| RSI, averages, volatility and correlation from finished days (UTC) | They do not jump during the day, and the result can be checked |
| A missing number never fits | Unknown is not small |
| "At least" and "at most" include the value | Easier to say than strictly greater |
| Older news through the same public interface, 100 posts per newsroom and click | No new recipient; the network's own search needs an account |
| A kept search alerts even if major-news alerts are off | Whoever asks for it wants it |
| Notes keep the price of the moment; unsaved text stays with its coin | So that an expectation can be checked later, and no text ends up at the wrong coin |
| Files are made from what is on screen; HP gives unrounded prices and UTC | One rule for every panel |
| Text that begins like a formula is marked as text | A spreadsheet must not run it |
| SAVE leaves out the confirmation of the notice and the copy of US figures | They belong to the browser or are public |

**Not done:** screens over past dates (would need every market's history at that time), a schedule, sharing.
