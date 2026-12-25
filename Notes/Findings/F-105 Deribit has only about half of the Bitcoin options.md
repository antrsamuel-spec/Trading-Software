---
id: F-105
found: 2026-12-25
area: data
tags: [finding]
---

# F-105: Deribit has only about half of the Bitcoin options

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Assumptions: [[D-053 Gamma model and its assumptions|D-053]] · Lesson: [[AC E1.1 Gamma, strike by strike]]

> **In plain words:** the app counts the options of one exchange. Another market has become about as large, so the numbers show only part of the picture. The pages say so now.

**What:** gamma levels and all option pages count the open options on Deribit. The new pages first called it "by far the largest market". That was true until 2025.

| Source | Figure |
|---|---|
| [CoinDesk, 30 September 2025](https://finance.yahoo.com/news/bitcoin-options-tied-blackrock-ibit-104343037.html) | Open options on the largest US Bitcoin fund: nearly 38 billion dollars. On Deribit: 32 billion. Shares of all open Bitcoin options: 45 % and 41.9 % |
| [Cryptonomist, 4 August 2026](https://en.cryptonomist.ch/2026/08/04/crypto-options-market-dynamics/) | Deribit had 49.3 % of the trade in options on coins; another exchange had 38 % of the trade in options on Ether |

The two count different things (open options and trade), and neither is a figure of today. Both say: about half.

**Consequence:** the firms behind the other options hedge as well. The amounts in dollars cover only part of the market, and walls that exist elsewhere are missing.

**Fix:** every option page says that other exchanges and funds are not counted. Lessons 5.9, E1.1 and E1.5 explain it.

**Not possible for now:** counting the rest. Option data of US exchanges is sold.

**Found by:** checking the statements in the new lessons once more before the end of the phase.
