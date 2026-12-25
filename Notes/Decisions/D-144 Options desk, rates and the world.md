---
id: D-144
date: 2026-12-25
status: active
tags: [decision, terminal, options, data, academy]
---

# D-144: Options desk, rates and the world

Index: [[DECISIONS]] · Plain English: [[PE-75 Options, rates and ships]] · Phase: [[Phase 58 - Options Desk and World]] · Legal: [[LG-46 Options desk and world page - legal check|LG-46]] · Builds on: [[D-053 Gamma model and its assumptions|D-053]], [[D-126 World economy from official sources|D-126]], [[D-127 Options and stress tests in the browser|D-127]], [[D-140 A globe, depth and quiet skies|D-140]]

> **In plain words:** eleven new pages in the terminal: what open options do to the price, where interest rates may go, how much oil is in storage, and what the earth looks like today, with ships, storms and straits. Each page has a lesson.

**Reason:** the owner sent a video of another product and asked for its features, in this app's own style, with lessons.

| Choice | Why |
|---|---|
| Only the features were taken. No name, text, layout or colour of the other product | Owner request; [[F-062 The app's branding resembled Binance's\|F-062]] |
| Eleven new terminal functions; existing pages (GC, ECST, FX, ECO, N, the News globe) were extended | Nothing is shown twice (D-124). Everything works with the command line, saving and up to twelve panels |
| Bitcoin, Ether and the other coins on Deribit instead of US stock indexes | Option data of US exchanges is sold. The calculations are the same |
| Same signs as the gamma levels of the chart: calls count plus, puts minus | One assumption in the whole app. Both programs are tested against the same file of expected numbers |
| The app writes its own record: every option near the price once an hour, the levels every five minutes | Deribit gives away no history of open interest. What is not written down is lost |
| FLOW separates what is observed (who started a trade) from what is estimated (what the other side must hedge) | Only the first is a fact |
| One 3D surface for all pages, in our own WebGL 2 code. Each has a flat picture or a table with the same numbers | One look, no library to license, and nobody needs 3D to read a number |
| The expected range uses the volatility index known when the day began | Otherwise the chart would show a range that nobody could have known |
| WIRP estimates the Fed's path from Treasury bills and shows how far such estimates were off | Prices of Fed-funds futures are sold |
| Ten years of US prices and energy figures come with the app; the browser asks only for what is newer | The labour bureau answers 25 questions a day per connection, the energy agency refuses browsers of other pages |
| The weights of the parts of inflation are calculated from the index numbers | [[F-101 The weights of US inflation follow from its index numbers\|F-101]] |
| Sea lanes are our own calculation on the app's own map | Real tracks are sold. The page says that they are not measured traffic |
| A small reader for satellite pictures instead of a library | A port needs a few tiles of a 280 MB file. It is about 70 lines |
| Time quarters: boxes on the chart, and a lesson that tests the idea | The idea is popular. The numbers say little for it ([[F-094 The quarter of the day explains little\|F-094]]) |
| Two elective tracks in the Academy | The seven required phases stay as they are |
| DATA puts every file together in the browser | No server is needed. Each file names its source and licence |

**Left out, because it is sold or not free to use:** forecasts of experts, Fed-funds futures, first versions of a figure before its corrections, live ships outside the Baltic Sea, options on US stock indexes.

**Left out on purpose:** opening hours of exchanges in the clocks (they show the time only); the weights of new cars and transport services (they do not follow from the numbers exactly enough).
